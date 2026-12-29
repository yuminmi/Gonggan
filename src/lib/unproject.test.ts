import { describe, expect, it } from 'vitest';
import {
  buildPointCloud,
  disparityToDepth,
  intrinsicsFromFov,
  srgbToLinear,
  unprojectPixel,
} from './unproject';

describe('intrinsicsFromFov', () => {
  it('puts the principal point at the image center', () => {
    const k = intrinsicsFromFov(640, 480, 60);
    expect(k.cx).toBe(320);
    expect(k.cy).toBe(240);
  });

  it('uses fx = (W/2) / tan(fov/2); 90° FOV gives fx = W/2', () => {
    const k = intrinsicsFromFov(640, 480, 90);
    expect(k.fx).toBeCloseTo(320);
    expect(k.fy).toBeCloseTo(320);
  });

  it('rejects invalid input', () => {
    expect(() => intrinsicsFromFov(0, 480, 60)).toThrow();
    expect(() => intrinsicsFromFov(640, 480, 180)).toThrow();
  });
});

describe('disparityToDepth', () => {
  it('maps disparity 1 to near and 0 to far', () => {
    expect(disparityToDepth(1, 0.5, 10)).toBeCloseTo(0.5);
    expect(disparityToDepth(0, 0.5, 10)).toBeCloseTo(10);
  });

  it('is monotonic: larger disparity means closer', () => {
    expect(disparityToDepth(0.8, 0.5, 10)).toBeLessThan(
      disparityToDepth(0.2, 0.5, 10),
    );
  });

  it('clamps values outside [0, 1]', () => {
    expect(disparityToDepth(2, 0.5, 10)).toBeCloseTo(0.5);
    expect(disparityToDepth(-1, 0.5, 10)).toBeCloseTo(10);
  });
});

describe('unprojectPixel', () => {
  const k = intrinsicsFromFov(640, 480, 90); // fx = 320

  it('projects the center pixel straight ahead (-Z)', () => {
    const [x, y, z] = unprojectPixel(320, 240, 2, k);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
    expect(z).toBeCloseTo(-2);
  });

  it('flips the image v axis so the top of the image is +Y', () => {
    const [, yTop] = unprojectPixel(320, 0, 1, k);
    const [, yBottom] = unprojectPixel(320, 480, 1, k);
    expect(yTop).toBeGreaterThan(0);
    expect(yBottom).toBeLessThan(0);
  });

  it('right image edge lies on the 45° ray for a 90° FOV', () => {
    const [x, , z] = unprojectPixel(640, 240, 3, k);
    expect(x).toBeCloseTo(3); // tan(45°) * depth
    expect(z).toBeCloseTo(-3);
  });
});

describe('srgbToLinear', () => {
  it('keeps the endpoints and darkens mid tones', () => {
    expect(srgbToLinear(0)).toBe(0);
    expect(srgbToLinear(1)).toBeCloseTo(1);
    expect(srgbToLinear(0.5)).toBeCloseTo(0.214, 3);
  });
});

describe('buildPointCloud', () => {
  const width = 4;
  const height = 2;
  const rgba = new Uint8ClampedArray(width * height * 4).fill(255);

  it('creates one point per sampled pixel', () => {
    const cloud = buildPointCloud({
      disparity: new Float32Array(width * height).map((_, i) => i),
      width,
      height,
      rgba,
      horizontalFovDeg: 60,
      near: 1,
      far: 5,
      step: 2,
    });
    expect(cloud.count).toBe(2 * 1);
    expect(cloud.positions.length).toBe(cloud.count * 3);
    expect(cloud.colors.length).toBe(cloud.count * 3);
  });

  it('handles a flat depth map without NaN', () => {
    const cloud = buildPointCloud({
      disparity: new Float32Array(width * height).fill(3),
      width,
      height,
      rgba,
      horizontalFovDeg: 60,
      near: 1,
      far: 5,
      step: 1,
    });
    expect(cloud.positions.every(Number.isFinite)).toBe(true);
  });

  it('rejects mismatched sizes and bad step', () => {
    const base = {
      disparity: new Float32Array(width * height),
      width,
      height,
      rgba,
      horizontalFovDeg: 60,
      near: 1,
      far: 5,
      step: 1,
    };
    expect(() =>
      buildPointCloud({ ...base, disparity: new Float32Array(3) }),
    ).toThrow();
    expect(() =>
      buildPointCloud({ ...base, rgba: new Uint8ClampedArray(4) }),
    ).toThrow();
    expect(() => buildPointCloud({ ...base, step: 0 })).toThrow();
  });
});
