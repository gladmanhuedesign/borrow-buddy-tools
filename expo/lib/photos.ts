import type { ImageSource } from "expo-image";

/** A bundled photo (a number) or a remote one, as expo-image takes it. */
export type Photo = ImageSource | number;

// The same stand-in photos the web app uses: one typical photo per tool type.
const standIns: Record<string, Photo> = {
  claw_hammer: require("../assets/tools/claw-hammer.webp"),
  hammer_drill: require("../assets/tools/hammer-drill.webp"),
  circular_saw: require("../assets/tools/circular-saw.webp"),
  miter_saw: require("../assets/tools/miter-saw.webp"),
  table_saw: require("../assets/tools/table-saw.webp"),
  paint_sprayer: require("../assets/tools/paint-sprayer.webp"),
};

/**
 * The photo a tool shows: its own photo always wins, otherwise its tool type's stand-in,
 * otherwise nothing (the grey "No photo yet" tile). Same rule as the web app, which the
 * backend applies to `photoUrl`; the bundled stand-ins cover a type whose shared one is not made yet.
 */
export function pickToolPhoto(tool: { photoUrl?: string | null; toolType?: string | null }): Photo | null {
  if (tool.photoUrl) return { uri: tool.photoUrl };
  if (tool.toolType) return standIns[tool.toolType] ?? null;
  return null;
}
