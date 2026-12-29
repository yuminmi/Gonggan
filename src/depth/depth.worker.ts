/**
 * Runs Depth Anything V2 (small) off the main thread so the UI and the
 * 3D canvas stay responsive while the model downloads and runs.
 */
import { pipeline } from '@huggingface/transformers';
import type { DepthRequest, DepthWorkerMessage, Device } from './messages';

const MODEL_ID = 'onnx-community/depth-anything-v2-small';

type Estimator = Awaited<ReturnType<typeof createEstimator>>;
let estimatorPromise: Promise<{ estimator: Estimator; device: Device }> | null =
  null;

function post(msg: DepthWorkerMessage, transfer: Transferable[] = []) {
  self.postMessage(msg, { transfer });
}

function createEstimator(device: Device) {
  return pipeline('depth-estimation', MODEL_ID, {
    device,
    progress_callback: (info: { status: string; progress?: number }) => {
      if (info.status === 'progress_total' && info.progress !== undefined) {
        post({ type: 'loading', progress: info.progress });
      }
    },
  });
}

/** `'gpu' in navigator` alone is not enough: an adapter must actually exist. */
async function hasWebGpuAdapter(): Promise<boolean> {
  const gpu = (navigator as Navigator & { gpu?: GPULike }).gpu;
  if (!gpu) return false;
  try {
    return (await gpu.requestAdapter()) !== null;
  } catch {
    return false;
  }
}
interface GPULike {
  requestAdapter(): Promise<unknown>;
}

async function loadEstimator() {
  if (await hasWebGpuAdapter()) {
    try {
      return {
        estimator: await createEstimator('webgpu'),
        device: 'webgpu' as const,
      };
    } catch (err) {
      console.warn('WebGPU init failed, falling back to WASM', err);
    }
  }
  return { estimator: await createEstimator('wasm'), device: 'wasm' as const };
}

self.onmessage = async (event: MessageEvent<DepthRequest>) => {
  const { id, imageUrl } = event.data;
  try {
    estimatorPromise ??= loadEstimator();
    const { estimator, device } = await estimatorPromise;
    post({ type: 'running', id, device });

    const start = performance.now();
    const output = await estimator(imageUrl);
    const result = Array.isArray(output) ? output[0] : output;
    const tensor = result.predicted_depth;
    const [height, width] = tensor.dims.slice(-2);
    // Copy into a fresh buffer we own, so it can be transferred (zero-copy).
    const disparity = new Float32Array(tensor.data as Float32Array);

    post(
      {
        type: 'result',
        id,
        disparity,
        width,
        height,
        device,
        inferenceMs: performance.now() - start,
      },
      [disparity.buffer],
    );
  } catch (err) {
    estimatorPromise = null; // allow a retry on the next request
    post({
      type: 'error',
      id,
      message: err instanceof Error ? err.message : String(err),
    });
  }
};
