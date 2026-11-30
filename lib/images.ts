/**
 * Card images are stored as links: either an https:// URL or an image
 * embedded as a data: URL (shrunk in the browser before saving, see
 * lib/import/shrink-images.ts). Nothing is uploaded or hosted by the app.
 */
export const MAX_IMAGE_URL_LENGTH = 2048;
/** ~300 KB of image data once base64-decoded. */
export const MAX_DATA_IMAGE_LENGTH = 400_000;

const DATA_IMAGE =
  /^data:image\/(png|jpe?g|gif|webp|avif|svg\+xml);base64,[A-Za-z0-9+/]+=*$/;

export function isDataImage(src: string): boolean {
  return src.startsWith("data:");
}

/** Whether `src` is an image source cards may use. */
export function isAllowedImageSrc(src: string): boolean {
  if (src.startsWith("data:")) {
    return src.length <= MAX_DATA_IMAGE_LENGTH && DATA_IMAGE.test(src);
  }
  if (src.length > MAX_IMAGE_URL_LENGTH) return false;
  try {
    return new URL(src).protocol === "https:";
  } catch {
    return false;
  }
}
