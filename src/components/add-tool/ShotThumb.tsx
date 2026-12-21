import { AlertCircle, Camera, Check, Loader2 } from "lucide-react";
import type { DraftItem } from "@/types/toolDraft";
import { isChecking } from "@/types/toolDraft";
import { ScanOverlay } from "@/components/motion/ScanOverlay";
import { cn } from "@/lib/utils";

const statusText = (item: DraftItem) =>
  item.outcome === "saved"
    ? "Added"
    : isChecking(item)
      ? "Checking"
      : item.stage === "ready"
        ? "Ready"
        : item.stage === "unsure"
          ? "Needs a name"
          : "Couldn't be read";

/** A small square photo with its status in the corner: spinner while checking, then a check. */
export const ShotThumb = ({ item, className, badge = true }: { item: DraftItem; className?: string; badge?: boolean }) => (
  <span className={cn("relative block h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-muted", className)}>
    {item.previewUrl ? (
      <img src={item.previewUrl} alt="" className="h-full w-full object-cover" />
    ) : (
      <span className="flex h-full w-full items-center justify-center text-muted-foreground">
        <Camera className="h-5 w-5" aria-hidden="true" />
      </span>
    )}
    {isChecking(item) && item.previewUrl && <ScanOverlay size="sm" />}
    {badge && (
      <span
        key={item.outcome === "saved" || item.stage === "ready" ? "check" : isChecking(item) ? "wait" : "flag"}
        className={cn(
          !isChecking(item) && "calm-pop",
          "absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full",
          item.outcome === "saved" || item.stage === "ready"
            ? "bg-brand text-brand-foreground"
            : isChecking(item)
              ? "bg-card text-brand-strong"
              : "bg-amber-soft text-amber",
        )}
      >
        {item.outcome === "saved" || item.stage === "ready" ? (
          <Check className="h-3 w-3" aria-hidden="true" />
        ) : isChecking(item) ? (
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        ) : (
          <AlertCircle className="h-3 w-3" aria-hidden="true" />
        )}
        <span className="sr-only">{statusText(item)}</span>
      </span>
    )}
  </span>
);
