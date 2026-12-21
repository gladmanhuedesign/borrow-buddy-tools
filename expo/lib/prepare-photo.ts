import { ImageManipulator } from "./native-photo";
import { fitWithin, PHOTO_MAX_EDGE } from "./photo-size";

export type Shot = { uri: string; width: number; height: number };
export type PreparedPhoto = { uri: string; base64: string };

/**
 * Shrinks a photo to about 1600 px on the long edge and saves it as a JPEG, on the phone,
 * before anything is sent. That also turns an iPhone HEIC photo into a JPEG.
 */
export async function preparePhoto(shot: Shot): Promise<PreparedPhoto> {
  if (!ImageManipulator) throw new Error("Photo tools are not in this build");
  const context = ImageManipulator.ImageManipulator.manipulate(shot.uri);
  if (Math.max(shot.width, shot.height) > PHOTO_MAX_EDGE) context.resize(fitWithin(shot.width, shot.height));
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: ImageManipulator.SaveFormat.JPEG, compress: 0.85, base64: true });
  if (!saved.base64) throw new Error("The photo could not be prepared");
  return { uri: saved.uri, base64: saved.base64 };
}
