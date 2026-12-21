import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DraftItem } from "@/types/toolDraft";
import { fly, photoCopy } from "@/components/motion/fly";
import { EASE, PARTS, calm, prefersReducedMotion } from "@/utils/motionTimings";
import { ShotThumb } from "./ShotThumb";

/** Shots that have already dropped into the tray, so a refresh or coming back does not replay them. */
const landed = new Set<string>();
/** A shot counts as new for a few seconds after it was taken. */
const isFresh = (item: DraftItem) => !item.draft || Date.now() - new Date(item.draft.created_at).getTime() < 8000;

interface ShotTrayProps {
  items: DraftItem[];
  onTakeAnother: () => void;
  onDone: () => void;
}

/** Where each camera shot lands: take another, or finish when the shelf is done. */
export const ShotTray = ({ items, onTakeAnother, onDone }: ShotTrayProps) => {
  const count = items.length;
  const tiles = useRef(new Map<string, HTMLLIElement>());
  const [arriving, setArriving] = useState<string | null>(null);
  const flew = useRef(new Set<string>());

  // A new shot: a short flash, then the photo shrinks from the middle of the screen into its tile.
  useEffect(() => {
    const fresh = items.filter((item) => !landed.has(item.key));
    for (const item of fresh) landed.add(item.key);
    const shot = fresh.filter((item) => item.previewUrl && isFresh(item)).at(-1);
    const tile = shot && tiles.current.get(shot.key);
    if (!shot?.previewUrl || !tile || prefersReducedMotion()) return;
    const to = tile.getBoundingClientRect();
    const size = Math.min(window.innerWidth, window.innerHeight) * 0.7;
    const [start, length] = PARTS.shotToTray.shrink;
    flew.current.add(shot.key);
    setArriving(shot.key);
    void fly({
      node: photoCopy(shot.previewUrl, "24px"),
      from: new DOMRect((window.innerWidth - size) / 2, (window.innerHeight - size) / 2, size, size),
      to,
      ms: length,
      delay: start,
      easing: EASE.inOut,
      fadeOut: false,
    }).then(() => setArriving((key) => (key === shot.key ? null : key)));
  }, [items]);
  return (
    <div className="mx-auto max-w-xl space-y-5">
      {arriving && (
        <span
          className="calm-flash fixed inset-0 z-[89] bg-card/85"
          style={calm(...PARTS.shotToTray.flash)}
          aria-hidden="true"
          data-testid="shot-flash"
        />
      )}
      <div className="text-center">
        <h2 className="text-2xl font-extrabold">
          {count} {count === 1 ? "tool" : "tools"} so far
        </h2>
        <p className="text-sm text-muted-foreground">One tool per photo · fill the frame</p>
      </div>

      <ul className="flex flex-wrap justify-center gap-2" aria-label="Photos taken">
        {items.map((item) => (
          <li
            key={item.key}
            ref={(node) => {
              if (node) tiles.current.set(item.key, node);
              else tiles.current.delete(item.key);
            }}
            className={arriving === item.key ? "opacity-0" : flew.current.has(item.key) ? undefined : "calm-fade"}
          >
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
