/**
 * Camera field-of-view helpers.
 *
 * Phones store a "35mm-equivalent focal length" in EXIF. By definition it is
 * the focal length that gives the same *diagonal* FOV on a 36×24mm frame
 * (diagonal ≈ 43.27mm). From that we get the diagonal FOV, then split it into
 * horizontal FOV using the photo's actual aspect ratio.
 */

const FULL_FRAME_DIAGONAL_MM = Math.hypot(36, 24); // ≈ 43.27

export function horizontalFovFrom35mm(
  focal35mm: number,
  width: number,
  height: number,
): number {
  if (!(focal35mm > 0)) throw new Error('Focal length must be positive');
  if (width <= 0 || height <= 0) throw new Error('Image size must be positive');

  const tanHalfDiagonal = FULL_FRAME_DIAGONAL_MM / (2 * focal35mm);
  // Image half-width is (width / diagonal) of the half-diagonal on the sensor.
  const tanHalfHorizontal =
    tanHalfDiagonal * (width / Math.hypot(width, height));
  return (2 * Math.atan(tanHalfHorizontal) * 180) / Math.PI;
}
