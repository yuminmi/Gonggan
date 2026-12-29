import exifr from 'exifr';

/**
 * Reads the 35mm-equivalent focal length from a photo's EXIF.
 * Returns null when it is missing — common for screenshots, edited images,
 * and photos sent through messengers (which strip metadata).
 */
export async function readFocal35mm(file: Blob): Promise<number | null> {
  try {
    const tags = await exifr.parse(file, ['FocalLengthIn35mmFormat']);
    const value = tags?.FocalLengthIn35mmFormat;
    return typeof value === 'number' && value > 0 ? value : null;
  } catch {
    return null; // unreadable metadata should never block the pipeline
  }
}
