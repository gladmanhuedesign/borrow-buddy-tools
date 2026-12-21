import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/router-compat";
import type { DraftItem } from "@/types/toolDraft";
import { CheckDraw } from "@/components/motion/CheckDraw";
import { PARTS, calm, settleDelay } from "@/utils/motionTimings";
import { ShotThumb } from "./ShotThumb";

interface DoneScreenProps {
  items: DraftItem[];
  onAddMore: () => void;
}

/** What was added, what was kept as a draft, and where to go next. */
export const DoneScreen = ({ items, onAddMore }: DoneScreenProps) => {
  const saved = items.filter((item) => item.outcome === "saved");
  const skipped = items.filter((item) => item.outcome === "skipped" && item.draft);

  return (
    <div className="mx-auto max-w-xl space-y-6 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
        <CheckDraw className="h-8 w-8" style={calm(200, 400)} />
      </span>
      <div>
        <h2 className="text-3xl font-extrabold">
          {saved.length === 0 ? "No tools added" : `${saved.length} ${saved.length === 1 ? "tool" : "tools"} added`}
        </h2>
        <p className="mt-1 text-muted-foreground">
          {saved.length === 0
            ? "Nothing was saved as a tool this time."
            : "They're in My Tools, shared with the groups you chose."}
        </p>
      </div>

      {saved.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 text-left" aria-label="Tools added">
          {saved.map((item, index) => (
            <li key={item.key} className="calm-settle" style={calm(settleDelay(index, saved.length), PARTS.toolAdded.settle[1])}>
              <Link
                to={`/tools/${item.toolId}`}
                className="block rounded-3xl bg-card p-2 shadow-card focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                <ShotThumb item={item} className="aspect-[4/3] h-auto w-full rounded-2xl" />
                <span className="block truncate px-1 pt-2 text-sm font-bold">{item.savedName}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {skipped.length > 0 && (
        <div className="space-y-2 text-left">
          <h3 className="text-sm font-bold">
            {skipped.length} skipped · kept as {skipped.length === 1 ? "a draft" : "drafts"} in My Tools
          </h3>
          <ul className="space-y-2">
            {skipped.map((item) => (
              <li
                key={item.key}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-3xl bg-card p-3 shadow-card"
              >
                <ShotThumb item={item} badge={false} className="h-12 w-12" />
                <p className="min-w-0 truncate font-semibold">{item.draft?.name || "Not named yet"}</p>
                <Link
                  to={`/tools/add?draft=${item.draft?.id}`}
                  className="flex min-h-11 items-center rounded-md px-2 text-sm font-semibold text-brand-strong underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                >
                  Review
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" className="h-14 rounded-full text-base" onClick={onAddMore}>
          <Camera className="h-5 w-5" aria-hidden="true" /> Add more
        </Button>
        <Button asChild variant="action" className="h-14 rounded-full text-base">
          <Link to="/tools">See my tools</Link>
        </Button>
      </div>
    </div>
  );
};
