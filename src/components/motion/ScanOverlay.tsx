import { cn } from "@/lib/utils";

const corners = [
  "left-4 top-4 border-l-2 border-t-2 rounded-tl-lg",
  "right-4 top-4 border-r-2 border-t-2 rounded-tr-lg",
  "left-4 bottom-4 border-b-2 border-l-2 rounded-bl-lg",
  "right-4 bottom-4 border-b-2 border-r-2 rounded-br-lg",
];

/** The "AI is looking" layer over a photo: a green line sweeping, and on large photos four breathing corners. */
export const ScanOverlay = ({ size = "lg" }: { size?: "sm" | "lg" }) => (
  <span
    className="pointer-events-none absolute inset-0 overflow-hidden"
    aria-hidden="true"
    data-testid="scan-overlay"
  >
    <span
      className={cn(
        "calm-scan-line absolute inset-x-0 bg-brand",
        size === "lg"
          ? "h-0.5 shadow-[0_0_14px_3px_var(--color-brand)]"
          : "h-px shadow-[0_0_6px_1px_var(--color-brand)]",
      )}
    />
    {size === "lg" &&
      corners.map((corner) => (
        <span
          key={corner}
          className={cn("calm-breathe absolute h-7 w-7 border-brand", corner)}
        />
      ))}
  </span>
);
