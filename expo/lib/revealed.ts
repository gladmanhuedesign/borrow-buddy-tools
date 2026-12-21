import AsyncStorage from "@react-native-async-storage/async-storage";

// The tools whose "fields fill in" reveal has played, so it plays once per tool, also after the app restarts.
const KEY = "hasit.revealed-drafts";
const KEEP = 200;
let seen: string[] = [];
const ready = AsyncStorage.getItem(KEY)
  .then((stored) => {
    const list: unknown = stored ? JSON.parse(stored) : [];
    if (Array.isArray(list)) seen = [...list.filter((id): id is string => typeof id === "string"), ...seen];
  })
  .catch(() => {});

/** True the first time it is asked about a draft, false ever after. */
export async function firstReveal(draftId: string): Promise<boolean> {
  await ready;
  if (seen.includes(draftId)) return false;
  seen = [...seen, draftId].slice(-KEEP);
  AsyncStorage.setItem(KEY, JSON.stringify(seen)).catch(() => {});
  return true;
}
