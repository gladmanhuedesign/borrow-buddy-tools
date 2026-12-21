import { AlertCircle, Camera, Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toolPowerSourceLabels } from "@/config/toolCategories";
import type { DraftItem } from "@/types/toolDraft";
import { isChecking } from "@/types/toolDraft";
import { ShotThumb } from "./ShotThumb";

interface CheckingQueueProps {
  items: DraftItem[];
  onStart: () => void;
  onTakeAnother: () => void;
  onDismiss: (key: string) => void;
}

const detail = (item: DraftItem) => {
  const power = item.draft?.power_source;
  return [item.draft?.brand, power ? (toolPowerSourceLabels[power as keyof typeof toolPowerSourceLabels] ?? power) : null]
    .filter(Boolean)
    .join(" · ");
};

/** Every photo of the batch with its own status; reviewing can start with the first result. */
export const CheckingQueue = ({ items, onStart, onTakeAnother, onDismiss }: CheckingQueueProps) => {
  const total = items.length;
  const open = items.filter((item) => item.outcome === "open" && item.stage !== "error");
  const done = items.filter((item) => !isChecking(item)).length;
  const ready = open.filter((item) => !isChecking(item)).length;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="text-center">
        <h2 className="text-2xl font-extrabold">
          Checking {total} {total === 1 ? "photo" : "photos"}
        </h2>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {done} of {total} done
        </p>
        <div
          className="mx-auto mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Photos checked"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
        >
          <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
        </div>
      </div>

      <ul className="space-y-2.5">
        {items.map((item) => (
          <li
            key={item.key}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-3xl bg-card p-3 shadow-card"
          >
            <ShotThumb item={item} badge={false} />
            <div className="min-w-0">
              {item.outcome === "saved" ? (
                <>
                  <p className="truncate font-bold">{item.savedName}</p>
                  <p className="text-sm text-muted-foreground">Added to My Tools</p>
                </>
              ) : item.stage === "error" ? (
                <>
                  <p className="font-bold">This photo couldn't be added</p>
                  <p className="text-sm text-warning">Take it again or choose another one.</p>
                </>
              ) : isChecking(item) ? (
                <div className="space-y-2" aria-label="Checking this photo">
                  <div className="h-3 w-32 animate-pulse rounded-full bg-muted" />
                  <div className="h-2.5 w-20 animate-pulse rounded-full bg-muted" />
                </div>
              ) : item.stage === "unsure" ? (
                <>
                  <p className="font-bold">Not sure what this is</p>
                  <p className="text-sm text-warning">You'll name it when you review</p>
                </>
              ) : item.stage === "failed" ? (
                <>
                  <p className="font-bold">Couldn't read this photo</p>
                  <p className="text-sm text-warning">You can fill it in yourself when you review</p>
                </>
              ) : (
                <>
                  <p className="truncate font-bold">{item.draft?.name || "Not named yet"}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {item.outcome === "skipped" ? "Kept as a draft" : detail(item) || "Ready to review"}
                  </p>
                </>
              )}
            </div>
            {item.stage === "error" ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-11 w-11 rounded-full"
                aria-label="Remove this photo"
                onClick={() => onDismiss(item.key)}
              >
                <X className="h-4 w-4" />
              </Button>
            ) : isChecking(item) ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-brand" aria-hidden="true" />
            ) : item.stage === "ready" || item.outcome === "saved" ? (
              <span className="calm-pop mr-2 flex h-6 w-6 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            ) : (
              <AlertCircle className="mr-2 h-5 w-5 text-amber" aria-hidden="true" />
            )}
          </li>
        ))}
      </ul>

      <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
        <Camera className="h-4 w-4" aria-hidden="true" /> Missed one?
        <button
          type="button"
          onClick={onTakeAnother}
          className="min-h-11 rounded-md font-semibold text-brand-strong underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
        >
          Take another photo
        </button>
      </p>

      <Button
        type="button"
        variant="action"
        className="h-14 w-full rounded-full text-base"
        disabled={ready === 0}
        onClick={onStart}
      >
        {ready === 0 ? "Checking your photos…" : `Start reviewing · ${ready} ready`}
      </Button>
    </div>
  );
};
