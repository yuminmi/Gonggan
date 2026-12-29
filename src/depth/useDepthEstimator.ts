import { useCallback, useEffect, useRef, useState } from 'react';
import type { Device, DepthWorkerMessage } from './messages';

export interface DepthResult {
  disparity: Float32Array;
  width: number;
  height: number;
  device: Device;
  inferenceMs: number;
}

export type DepthStatus =
  | { kind: 'idle' }
  | { kind: 'loading'; progress: number }
  | { kind: 'running'; device: Device }
  | { kind: 'done' }
  | { kind: 'error'; message: string };

export function useDepthEstimator() {
  const workerRef = useRef<Worker | null>(null);
  const requestId = useRef(0);
  const pending = useRef(
    new Map<
      number,
      { resolve: (r: DepthResult) => void; reject: (e: Error) => void }
    >(),
  );
  const [status, setStatus] = useState<DepthStatus>({ kind: 'idle' });

  useEffect(() => {
    const worker = new Worker(new URL('./depth.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;
    const requests = pending.current;

    worker.onmessage = (event: MessageEvent<DepthWorkerMessage>) => {
      const msg = event.data;
      switch (msg.type) {
        case 'loading':
          setStatus({ kind: 'loading', progress: msg.progress });
          break;
        case 'running':
          setStatus({ kind: 'running', device: msg.device });
          break;
        case 'result': {
          setStatus({ kind: 'done' });
          requests.get(msg.id)?.resolve(msg);
          requests.delete(msg.id);
          break;
        }
        case 'error':
          setStatus({ kind: 'error', message: msg.message });
          requests.get(msg.id)?.reject(new Error(msg.message));
          requests.delete(msg.id);
          break;
      }
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
      requests.forEach((p) => p.reject(new Error('Worker terminated')));
      requests.clear();
    };
  }, []);

  const estimate = useCallback((imageUrl: string) => {
    const worker = workerRef.current;
    if (!worker) return Promise.reject(new Error('Worker not ready'));
    const id = ++requestId.current;
    return new Promise<DepthResult>((resolve, reject) => {
      pending.current.set(id, { resolve, reject });
      worker.postMessage({ id, imageUrl });
    });
  }, []);

  return { status, estimate };
}
