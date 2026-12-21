/** Photos are shrunk on the device before upload: faster checks and no size errors. */
export const PHOTO_MAX_EDGE = 1600;
export const PHOTO_ACCEPT = "image/*,.heic,.heif";
/** How many photos one pick from the library may hold. */
export const MAX_PHOTOS_PER_PICK = 20;

/** The size a photo is drawn at so its long edge is at most `max`; never enlarges. */
export function fitWithin(width: number, height: number, max: number = PHOTO_MAX_EDGE) {
  const longest = Math.max(width, height);
  if (longest <= max || longest === 0) return { width, height };
  const scale = max / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** iPhone photos (HEIC/HEIF), recognised by type or by file name when the browser gives no type. */
export function looksLikeHeic(file: { name: string; type: string }): boolean {
  return /image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
}

/** Anything that can be a photo: an image type, or an iPhone file the browser could not label. */
export function isPhotoFile(file: { name: string; type: string }): boolean {
  return file.type.startsWith("image/") || looksLikeHeic(file);
}

async function decode(file: Blob): Promise<ImageBitmap> {
  return createImageBitmap(file, { imageOrientation: "from-image" });
}

/**
 * Turns a picked photo into a JPEG of at most 1600 px on its long edge.
 * Browsers that cannot read HEIC themselves load a converter only then.
 * Runs in the browser only (call it from an event handler or an effect).
 */
export async function preparePhoto(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await decode(file);
  } catch {
    const { heicTo } = await import("heic-to");
    const jpeg = await heicTo({ blob: file, type: "image/jpeg", quality: 0.92 });
    bitmap = await decode(jpeg);
  }

  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot prepare photos");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not prepare the photo"))), "image/jpeg", 0.85);
  });
}
