/**
 * One table for every motion moment. Rules: calm, no one-off longer than 1.2s,
 * nothing blocks a tap, reduced motion turns everything into a short fade.
 */
export const MAX_MOMENT_MS = 1200;
export const REDUCED_FADE_MS = 200;

/** The scan line repeats only while a photo is being checked, so it is not a one-off. */
export const SCAN_SWEEP_MS = 2600;

export const EASE = {
  inOut: "cubic-bezier(0.45, 0, 0.55, 1)",
  out: "cubic-bezier(0.22, 1, 0.36, 1)",
  overshoot: "cubic-bezier(0.34, 1.4, 0.64, 1)",
} as const;

/** Total length of each one-off moment, in milliseconds. */
export const MOMENT_MS = {
  labelChips: 900,
  fieldsFill: 1200,
  shotToTray: 800,
  toolAdded: 1100,
  requestSent: 900,
  requestApproved: 1200,
} as const;

export const FIELD_STAGGER_MS = 200;
export const FIELD_MS = 200;
export const LABEL_CHIP_STAGGER_MS = 300;
export const LABEL_CHIP_MS = 300;
export const MAX_LABEL_CHIPS = 3;

const lastFieldSlot = Math.floor(
  (MOMENT_MS.fieldsFill - FIELD_MS) / FIELD_STAGGER_MS,
);

/** When the nth filled field starts; late fields share the last slot so the reveal still ends on time. */
export const fieldDelay = (index: number) =>
  Math.min(Math.max(index, 0), lastFieldSlot) * FIELD_STAGGER_MS;

export const labelChipDelay = (index: number) =>
  Math.min(Math.max(index, 0), MAX_LABEL_CHIPS - 1) * LABEL_CHIP_STAGGER_MS;

/** Parts of the longer moments: [start, length]. Each must end inside its moment. */
export const PARTS = {
  shotToTray: { flash: [0, 150], shrink: [0, 800] },
  toolAdded: {
    flight: [0, 700],
    segment: [600, 400],
    settle: [0, 500],
    badge: [500, 300],
  },
  requestSent: { press: [0, 150], flight: [100, 600], pulse: [650, 250] },
  requestApproved: {
    slide: [0, 700],
    burst: [650, 350],
    check: [800, 300],
    words: [900, 300],
  },
} as const satisfies Record<string, Record<string, readonly [number, number]>>;

/** How far apart the added tools settle on the done screen, so any number of them fits. */
export const settleDelay = (index: number, count: number) => {
  const [, length] = PARTS.toolAdded.settle;
  const room = PARTS.toolAdded.badge[0] - length + 300;
  const step = count > 1 ? Math.min(90, room / (count - 1)) : 0;
  return Math.round(index * step);
};

/** Inline timing for a `calm-*` class. */
export const calm = (start: number, length?: number) => ({
  animationDelay: `${start}ms`,
  ...(length === undefined ? {} : { animationDuration: `${length}ms` }),
});

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
