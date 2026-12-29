import { describe, expect, it } from 'vitest';
import { horizontalFovFrom35mm } from './camera';

describe('horizontalFovFrom35mm', () => {
  it('matches the full-frame definition on a 3:2 frame (50mm ≈ 39.6°)', () => {
    // On a 36×24 frame horizontal FOV = 2·atan(18 / f).
    expect(horizontalFovFrom35mm(50, 3, 2)).toBeCloseTo(
      (2 * Math.atan(18 / 50) * 180) / Math.PI,
      5,
    );
  });

  it('gives ~67° for a typical phone main camera (26mm, 4:3 landscape)', () => {
    expect(horizontalFovFrom35mm(26, 4032, 3024)).toBeCloseTo(67.3, 0);
  });

  it('gives ~106° for a phone ultra-wide (13mm, 4:3 landscape)', () => {
    expect(horizontalFovFrom35mm(13, 4032, 3024)).toBeCloseTo(106.1, 0);
  });

  it('gives a narrower horizontal FOV for portrait photos', () => {
    const landscape = horizontalFovFrom35mm(26, 4032, 3024);
    const portrait = horizontalFovFrom35mm(26, 3024, 4032);
    expect(portrait).toBeLessThan(landscape);
  });

  it('rejects invalid input', () => {
    expect(() => horizontalFovFrom35mm(0, 4, 3)).toThrow();
    expect(() => horizontalFovFrom35mm(26, 0, 3)).toThrow();
  });
});
