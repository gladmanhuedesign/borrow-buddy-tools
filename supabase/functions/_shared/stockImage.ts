/** Shared rules for stand-in photos (one typical photo per tool type). No runtime-specific imports. */

export const STOCK_IMAGE_BUCKET = "tool-type-images";

/** Limits for stand-in photos triggered from the app (the one-off backfill is not counted). */
export const STOCK_IMAGE_LIMITS = { perUserPerHour: 5, perDay: 30 } as const;

/** The one prompt every stand-in photo is made with, so they all match. */
export function stockImagePrompt(label: string): string {
  const name = label.trim().toLowerCase();
  return (
    `A realistic product photo of a typical ${name}. ` +
    "A generic tool with no brand names, no logos and no readable text or lettering anywhere. " +
    "It rests on a light, plain workshop bench with a plain light background, in soft natural light. " +
    "Three-quarter view, centred, the whole tool visible and filling most of the frame. " +
    "Landscape 4:3 photo, sharp focus, no people, no hands, no other objects."
  );
}

export interface ToolPhotoSource {
  imageUrl?: string | null | undefined;
  toolType?: string | null | undefined;
}

export interface ToolPhoto {
  url: string | null;
  /** True when the photo is the tool type's stand-in rather than the tool's own photo. */
  isStandIn: boolean;
}

/**
 * Which photo a tool shows: its own photo always wins; otherwise the stand-in of
 * its tool type when one is ready; otherwise none (the grey "No photo yet" tile).
 */
export function pickToolPhoto(
  tool: ToolPhotoSource,
  standInFor: (slug: string) => string | null | undefined,
): ToolPhoto {
  const own = tool.imageUrl?.trim();
  if (own) return { url: own, isStandIn: false };
  const standIn = tool.toolType ? standInFor(tool.toolType) : null;
  return standIn ? { url: standIn, isStandIn: true } : { url: null, isStandIn: false };
}

/** Whether a limit window is used up. */
export function overLimit(userCountLastHour: number, totalCountLastDay: number): "user" | "global" | null {
  if (userCountLastHour >= STOCK_IMAGE_LIMITS.perUserPerHour) return "user";
  if (totalCountLastDay >= STOCK_IMAGE_LIMITS.perDay) return "global";
  return null;
}
