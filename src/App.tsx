import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import { useDepthEstimator, type DepthResult } from './depth/useDepthEstimator';
import { horizontalFovFrom35mm } from './lib/camera';
import { readFocal35mm } from './lib/exif';
import { downscaleToBlobUrl, loadImage, readPixels } from './lib/image';
import { buildPointCloud } from './lib/unproject';
import { PointCloud } from './scene/PointCloud';

/** Longest image side sent to the model (bounds inference time & memory). */
const MAX_INPUT_SIDE = 1024;
/** Target upper bound on rendered points (keeps the GPU comfortable). */
const MAX_POINTS = 250_000;
/** Closest depth the relative depth is mapped to (meters, assumed). */
const NEAR = 0.8;
const DEFAULT_FAR = 6;
/** Used when the photo has no EXIF focal length (typical phone main camera). */
const DEFAULT_FOV = 65;

interface Capture {
  depth: DepthResult;
  rgba: Uint8ClampedArray;
  previewUrl: string;
  /** EXIF 35mm-equivalent focal length, if the photo had one. */
  focal35mm: number | null;
}

export default function App() {
  const { status, estimate } = useDepthEstimator();
  const [capture, setCapture] = useState<Capture | null>(null);
  const [fov, setFov] = useState(DEFAULT_FOV);
  const [far, setFar] = useState(DEFAULT_FAR);
  const [error, setError] = useState<string | null>(null);

  // Revoke the old preview URL when a new photo replaces it.
  useEffect(() => {
    const url = capture?.previewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [capture?.previewUrl]);

  async function handleFile(file: File) {
    setError(null);
    const fileUrl = URL.createObjectURL(file);
    try {
      const [img, focal35mm] = await Promise.all([
        loadImage(fileUrl),
        readFocal35mm(file),
      ]);
      const small = await downscaleToBlobUrl(img, MAX_INPUT_SIDE);
      const depth = await estimate(small.url);
      // Color buffer at exactly the depth map's resolution.
      const rgba = readPixels(img, depth.width, depth.height);
      // The browser already applied EXIF rotation, so natural* is the
      // orientation we render in — the right aspect for the FOV split.
      setFov(
        focal35mm
          ? Math.round(
              horizontalFovFrom35mm(
                focal35mm,
                img.naturalWidth,
                img.naturalHeight,
              ),
            )
          : DEFAULT_FOV,
      );
      setFar(DEFAULT_FAR);
      setCapture({ depth, rgba, previewUrl: small.url, focal35mm });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      URL.revokeObjectURL(fileUrl);
    }
  }

  // Re-runs only the cheap geometry step when FOV changes (no re-inference).
  const cloud = useMemo(() => {
    if (!capture) return null;
    const { width, height, disparity } = capture.depth;
    const step = Math.max(
      1,
      Math.ceil(Math.sqrt((width * height) / MAX_POINTS)),
    );
    return buildPointCloud({
      disparity,
      width,
      height,
      rgba: capture.rgba,
      horizontalFovDeg: fov,
      near: NEAR,
      far,
      step,
    });
  }, [capture, fov, far]);

  const busy = status.kind === 'loading' || status.kind === 'running';

  return (
    <div className="app">
      <aside className="panel">
        <h1>Room Stager</h1>
        <p className="hint">방 사진 한 장 → 깊이 추정 → 3D 포인트 클라우드</p>

        <label className="file">
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = '';
            }}
          />
          <span>{busy ? '처리 중…' : '사진 선택'}</span>
        </label>

        <StatusLine status={status} error={error} />

        {capture && (
          <>
            <img className="preview" src={capture.previewUrl} alt="입력 사진" />
            <label className="slider">
              카메라 시야각(FOV) {fov}°
              <input
                type="range"
                min={30}
                max={130}
                value={fov}
                onChange={(e) => setFov(Number(e.target.value))}
              />
              <small className="hint">
                {capture.focal35mm
                  ? `EXIF 초점거리 ${capture.focal35mm}mm(35mm 환산)에서 자동 계산`
                  : 'EXIF 정보 없음 · 기본값(가정). 광각 사진이면 값을 올려 보세요'}
              </small>
            </label>
            <label className="slider">
              가장 먼 곳 거리 {far.toFixed(1)}m
              <input
                type="range"
                min={2}
                max={15}
                step={0.5}
                value={far}
                onChange={(e) => setFar(Number(e.target.value))}
              />
              <small className="hint">
                방이 사다리꼴로 휘어 보이면 이 값을 조절해 보세요
              </small>
            </label>
            <dl className="stats">
              <dt>깊이 맵</dt>
              <dd>
                {capture.depth.width}×{capture.depth.height}
              </dd>
              <dt>포인트 수</dt>
              <dd>{cloud?.count.toLocaleString()}</dd>
              <dt>추론 장치</dt>
              <dd>{capture.depth.device}</dd>
              <dt>추론 시간</dt>
              <dd>{Math.round(capture.depth.inferenceMs)} ms</dd>
            </dl>
          </>
        )}
      </aside>

      <main className="viewport">
        {/* Camera starts at the photo's viewpoint (origin, looking down -Z). */}
        <Canvas
          camera={{ position: [0, 0, 0.01], fov: 60, near: 0.01, far: 100 }}
        >
          <color attach="background" args={['#111318']} />
          {cloud && <PointCloud cloud={cloud} pointSize={0.012} />}
          <OrbitControls
            target={[0, 0, -(NEAR + DEFAULT_FAR) / 4]}
            makeDefault
          />
        </Canvas>
      </main>
    </div>
  );
}

function StatusLine({
  status,
  error,
}: {
  status: ReturnType<typeof useDepthEstimator>['status'];
  error: string | null;
}) {
  if (error) return <p className="status error">오류: {error}</p>;
  switch (status.kind) {
    case 'loading':
      return (
        <p className="status">
          모델 다운로드 중… {Math.round(status.progress)}%
        </p>
      );
    case 'running':
      return <p className="status">깊이 추정 중 ({status.device})…</p>;
    case 'error':
      return <p className="status error">오류: {status.message}</p>;
    default:
      return null;
  }
}
