import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DraftItem } from "@/types/toolDraft";
import { ShotThumb } from "./ShotThumb";

interface ShotTrayProps {
  items: DraftItem[];
  onTakeAnother: () => void;
  onDone: () => void;
}

/** Where each camera shot lands: take another, or finish when the shelf is done. */
export const ShotTray = ({ items, onTakeAnother, onDone }: ShotTrayProps) => {
  const count = items.length;
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="text-center">
        <h2 className="text-2xl font-extrabold">
          {count} {count === 1 ? "tool" : "tools"} so far
        </h2>
        <p className="text-sm text-muted-foreground">One tool per photo · fill the frame</p>
      </div>

      <ul className="flex flex-wrap justify-center gap-2" aria-label="Photos taken">
        {items.map((item) => (
          <li key={item.key}>
            <ShotThumb item={item} className="h-20 w-20" />
          </li>
        ))}
      </ul>
      <p className="text-center text-sm text-muted-foreground">
        Each photo is checked while you keep going. You review every tool before it's saved.
      </p>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
        <Button type="button" variant="outline" className="h-14 rounded-full text-base" onClick={onTakeAnother}>
          <Camera className="h-5 w-5" aria-hidden="true" /> Take another photo
        </Button>
        <Button type="button" variant="action" className="h-14 rounded-full px-6 text-base" onClick={onDone}>
          Done · {count}
        </Button>
      </div>
    </div>
  );
};
