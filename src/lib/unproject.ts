/**
 * Turns a depth map + photo into a colored 3D point cloud.
 *
 * Pipeline (per pixel):
 *   1. model output (relative disparity) -> metric-ish depth z   (disparityToDepth)
 *   2. pixel (u, v) + depth z -> camera-space point (X, Y, Z)    (unprojectPixel)
 *
 * Coordinate conventions:
 *   - Image space: origin top-left, u to the right, v downward (pixels).
 *   - Camera space (three.js): camera at origin, looking down -Z, +Y up, +X right.
 */

export interface Intrinsics {
  /** Focal length in pixels (x / y). */
  fx: number;
  fy: number;
  /** Principal point (optical center) in pixels. */
  cx: number;
  cy: number;
}

/**
 * Builds pinhole intrinsics from an assumed horizontal field of view.
 * A single photo does not tell us the real FOV, so this is an assumption
 * (typical phone main cameras are roughly 60–70° horizontal).
 */
export function intrinsicsFromFov(
  width: number,
  height: number,
  horizontalFovDeg: number,
): Intrinsics {
  if (width <= 0 || height <= 0) throw new Error('Image size must be positive');
  if (horizontalFovDeg <= 0 || horizontalFovDeg >= 180) {
    throw new Error('FOV must be between 0 and 180 degrees');
  }
  const halfFov = (horizontalFovDeg * Math.PI) / 360;
  const fx = width / 2 / Math.tan(halfFov);
  // Square pixels: same focal length in both axes.
  return { fx, fy: fx, cx: width / 2, cy: height / 2 };
}

/**
 * Depth Anything outputs *relative inverse depth* (bigger = closer) with an
 * unknown scale and shift. We normalize it to [0, 1] and map it so that
 * the closest pixel lands at `near` and the farthest at `far`, interpolating
 * in inverse-depth space (which keeps the model's relative structure).
 */
export function disparityToDepth(
  normalizedDisparity: number,
  near: number,
  far: number,
): number {
  const d = Math.min(1, Math.max(0, normalizedDisparity));
  const invDepth = d * (1 / near - 1 / far) + 1 / far;
  return 1 / invDepth;
}

/** Pixel + depth -> camera-space point (three.js convention). */
export function unprojectPixel(
  u: number,
  v: number,
  depth: number,
  k: Intrinsics,
): [number, number, number] {
  const x = ((u - k.cx) * depth) / k.fx;
  const y = -((v - k.cy) * depth) / k.fy; // image v goes down, three.js Y goes up
  const z = -depth; // camera looks down -Z
  return [x, y, z];
}

/**
 * Photo pixels are sRGB-encoded; three.js vertex colors are expected in
 * linear space (it re-encodes to sRGB on output). Standard sRGB transfer curve.
 */
export function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export interface PointCloudInput {
  /** Raw model output, row-major, length = width * height. */
  disparity: Float32Array;
  width: number;
  height: number;
  /** RGBA bytes with the same width/height as the depth map. */
  rgba: Uint8ClampedArray;
  horizontalFovDeg: number;
  near: number;
  far: number;
  /** Use every `step`-th pixel in each axis (1 = all pixels). */
  step: number;
}

export interface PointCloud {
  positions: Float32Array;
  colors: Float32Array;
  count: number;
}

export function buildPointCloud(input: PointCloudInput): PointCloud {
  const { disparity, width, height, rgba, step } = input;
  if (disparity.length !== width * height) {
    throw new Error('Depth map size does not match width * height');
  }
  if (rgba.length !== width * height * 4) {
    throw new Error('Color image size does not match depth map');
  }
  if (!Number.isInteger(step) || step < 1) {
    throw new Error('step must be a positive integer');
  }

  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < disparity.length; i++) {
    const d = disparity[i];
    if (d < min) min = d;
    if (d > max) max = d;
  }
  const range = max - min || 1; // flat depth map -> avoid divide by zero

  const k = intrinsicsFromFov(width, height, input.horizontalFovDeg);
  const cols = Math.ceil(width / step);
  const rows = Math.ceil(height / step);
  const count = cols * rows;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  let p = 0;
  for (let v = 0; v < height; v += step) {
    for (let u = 0; u < width; u += step) {
      const i = v * width + u;
      const depth = disparityToDepth(
        (disparity[i] - min) / range,
        input.near,
        input.far,
      );
      // Sample at the pixel center (+0.5) for an unbiased projection.
      const [x, y, z] = unprojectPixel(u + 0.5, v + 0.5, depth, k);
      positions[p * 3] = x;
      positions[p * 3 + 1] = y;
      positions[p * 3 + 2] = z;
      colors[p * 3] = srgbToLinear(rgba[i * 4] / 255);
      colors[p * 3 + 1] = srgbToLinear(rgba[i * 4 + 1] / 255);
      colors[p * 3 + 2] = srgbToLinear(rgba[i * 4 + 2] / 255);
      p++;
    }
  }

  return { positions, colors, count };
}
