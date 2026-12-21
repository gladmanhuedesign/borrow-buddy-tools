/** The long edge a photo is shrunk to before it is sent, as on the website. */
export const PHOTO_MAX_EDGE = 1600;
/** How many photos can be picked from the library at once. */
export const MAX_PHOTOS_PER_PICK = 20;

/** The size that fits inside `max` on the long edge, keeping the shape; never larger than the original. */
export function fitWithin(width: number, height: number, max = PHOTO_MAX_EDGE): { width: number; height: number } {
  const long = Math.max(width, height);
  if (!(long > max)) return { width, height };
  const scale = max / long;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
