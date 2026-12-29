/** Browser-only helpers for reading image pixels. */

export async function loadImage(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  await img.decode(); // rejects if the file is not a valid image
  return img;
}

/**
 * Resamples the photo to exactly the depth map's size, so pixel (u, v)
 * in the color buffer matches pixel (u, v) in the depth map.
 */
export function readPixels(
  img: HTMLImageElement,
  width: number,
  height: number,
): Uint8ClampedArray {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  ctx.drawImage(img, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height).data;
}

/**
 * Downscales big photos (phone cameras are 12MP+) before inference.
 * The pipeline returns depth at the input resolution, so this also bounds
 * memory and point count. Returns a same-origin blob URL the worker can fetch.
 */
export async function downscaleToBlobUrl(
  img: HTMLImageElement,
  maxSide: number,
): Promise<{ url: string; width: number; height: number }> {
  const scale = Math.min(
    1,
    maxSide / Math.max(img.naturalWidth, img.naturalHeight),
  );
  const width = Math.round(img.naturalWidth * scale);
  const height = Math.round(img.naturalHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  ctx.drawImage(img, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.92),
  );
  if (!blob) throw new Error('Failed to encode image');
  return { url: URL.createObjectURL(blob), width, height };
}
