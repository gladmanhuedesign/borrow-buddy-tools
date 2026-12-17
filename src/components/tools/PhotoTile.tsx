import { ReactNode } from "react";
import { Link } from "@/lib/router-compat";
import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";

interface PhotoTileProps {
  /** Tool (or item) name, shown bold in the white card. */
  title: string;
  /** Where the whole tile leads. Without it the tile is not clickable. */
  to?: string;
  imageUrl?: string | null;
  /** Chips on the photo, e.g. a white type pill (left) and a status pill (right). */
  topLeft?: ReactNode;
  topRight?: ReactNode;
  /** Detail lines under the title (person, due date...). */
  children?: ReactNode;
  /** Buttons; sit to the right of the text when there is room, otherwise full width below it. */
  actions?: ReactNode;
  /** Shown left of the text in the white card, e.g. a person's avatar. */
  leading?: ReactNode | undefined;
  /**
   * normal: about 300px tall. large / small fill their grid cell from 768px up
   * (a 2x2 feature tile and a compact one-row tile); on phones large is about
   * 280px tall and small falls back to the normal height.
   */
  size?: "normal" | "large" | "small";
  className?: string | undefined;
}

const tileSize = {
  normal: "min-h-[300px]",
  large: "min-h-[280px]",
  small: "min-h-[300px] md:min-h-[200px]",
};
const cardSize = {
  normal: "p-3.5",
  large: "p-3.5 md:p-5",
  small: "p-3.5 md:p-3",
};
const titleSize = {
  normal: "text-[17px] font-bold",
  large: "text-lg font-extrabold md:text-[22px]",
  small: "text-[17px] font-bold md:text-base",
};

/**
 * The shared "Paper band" tile: the photo is the whole tile and a white card
 * floats on it at the bottom. Used for activity, and meant for tool lists too.
 */
export const PhotoTile = ({
  title,
  to,
  imageUrl,
  topLeft,
  topRight,
  children,
  actions,
  leading,
  size = "normal",
  className,
}: PhotoTileProps) => {
  return (
    <article
      className={cn(
        "group relative isolate flex flex-col justify-between gap-3 overflow-hidden rounded-3xl bg-secondary p-3 shadow-elevated",
        tileSize[size],
        className,
      )}
    >
      {imageUrl && (
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col items-start gap-2">
          {topLeft}
          {!imageUrl && (
            <span className="flex items-center gap-1.5 pl-1 text-sm font-medium text-muted-foreground">
              <Camera className="h-4 w-4" aria-hidden="true" />
              No photo yet
            </span>
          )}
        </div>
        <div className="flex flex-col items-end gap-2 [&>*]:shadow-card">{topRight}</div>
      </div>

      <div
        className={cn(
          "flex flex-wrap items-end gap-x-3 gap-y-3 rounded-[18px] bg-card text-card-foreground shadow-card",
          cardSize[size],
        )}
      >
        <div className={cn("flex min-w-0 grow-[999] items-center gap-3", size === "large" ? "basis-56" : "basis-36")}>
          {leading}
          <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className={cn("line-clamp-2 leading-snug", titleSize[size])}>
            {to ? (
              <Link
                to={to}
                className="outline-hidden after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
              >
                {title}
              </Link>
            ) : (
              title
            )}
          </h3>
          {children}
          </div>
        </div>
        {actions && (
          <div className="relative z-10 flex grow gap-2 [&>*]:flex-1">{actions}</div>
        )}
      </div>
    </article>
  );
};
