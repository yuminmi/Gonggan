/** Message contract between the main thread and depth.worker.ts. */

export type Device = 'webgpu' | 'wasm';

export interface DepthRequest {
  id: number;
  /** Any URL the worker can fetch (blob: URLs from the same origin work). */
  imageUrl: string;
}

export type DepthWorkerMessage =
  | { type: 'loading'; progress: number }
  | { type: 'running'; id: number; device: Device }
  | {
      type: 'result';
      id: number;
      disparity: Float32Array;
      width: number;
      height: number;
      device: Device;
      inferenceMs: number;
    }
  | { type: 'error'; id: number; message: string };
