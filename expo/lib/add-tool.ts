import { router } from "expo-router";

import { type DraftItem, isChecking } from "./drafts";
import { ImagePicker } from "./native-photo";
import { MAX_PHOTOS_PER_PICK } from "./photo-size";
import type { Shot } from "./prepare-photo";

/** Opens the phone's photo library for up to 20 photos. Returns nothing when the person backs out. */
export async function pickPhotos(): Promise<Shot[]> {
  if (!ImagePicker) return [];
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: true,
    selectionLimit: MAX_PHOTOS_PER_PICK,
    orderedSelection: true,
    quality: 1,
  });
  if (result.canceled) return [];
  return result.assets
    .slice(0, MAX_PHOTOS_PER_PICK)
    .map((asset) => ({ uri: asset.uri, width: asset.width, height: asset.height }));
}

/** After the photos are in: one photo goes straight to its review card, several go to the checking list. */
export function continueAfterPhotos(batchId: string, count: number) {
  router.replace({ pathname: count === 1 ? "/add-tool/review" : "/add-tool/checking", params: { batch: batchId } });
}

export const readyCount = (items: DraftItem[]) =>
  items.filter((item) => item.outcome === "open" && !isChecking(item)).length;

export const toolsWord = (count: number) => (count === 1 ? "1 tool" : `${count} tools`);
export const photosWord = (count: number) => (count === 1 ? "1 photo" : `${count} photos`);
