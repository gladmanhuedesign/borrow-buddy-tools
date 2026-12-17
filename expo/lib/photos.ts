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
 * otherwise nothing (the grey "No photo yet" tile). Same rule as the web app.
 */
export function pickToolPhoto(tool: { photo?: Photo | null; toolType?: string | null }) {
  if (tool.photo) return tool.photo;
  if (tool.toolType) return standIns[tool.toolType] ?? null;
  return null;
}
