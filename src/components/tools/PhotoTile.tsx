import { ReactNode } from "react";
import { Link } from "react-router-dom";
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
  className?: string;
}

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
  className,
}: PhotoTileProps) => {
  return (
    <article
      className={cn(
        "group relative isolate flex min-h-[300px] flex-col justify-between gap-3 overflow-hidden rounded-3xl bg-secondary p-3 shadow-elevated",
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

      <div className="flex flex-wrap items-end gap-x-3 gap-y-3 rounded-[18px] bg-card p-3.5 text-card-foreground shadow-card">
        <div className="min-w-0 grow-[999] basis-36 space-y-1.5">
          <h3 className="line-clamp-2 text-[17px] font-bold leading-snug">
            {to ? (
              <Link
                to={to}
                className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
              >
                {title}
              </Link>
            ) : (
              title
            )}
          </h3>
          {children}
        </div>
        {actions && (
          <div className="relative z-10 flex grow gap-2 [&>*]:flex-1">{actions}</div>
        )}
      </div>
    </article>
  );
};
