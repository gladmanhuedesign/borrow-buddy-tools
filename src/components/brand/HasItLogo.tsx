import markOnLight from "@/assets/hasit-mark.svg";
import markOnDark from "@/assets/hasit-mark-on-dark.svg";
import { cn } from "@/lib/utils";

type HasItLogoProps = {
  /** Font size of the word in px; the mark scales with it. */
  size?: number;
  /** "light" for light backgrounds (green mark, ink word), "dark" for dark ones (light green mark, white word). */
  tone?: "light" | "dark";
  className?: string;
  /** Extra classes for the word, e.g. to hide it at some widths and leave the mark. */
  wordClassName?: string;
};

/**
 * The capital I, drawn rather than typed: in Plus Jakarta Sans a capital I looks like a lowercase l.
 * Units are 1/100 em: a 17 × 71.5 stem (the cap height) with a 40 × 12 bar at the top and bottom.
 */
const LetterI = () => (
  <svg
    viewBox="0 0 40 71.5"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
    className="ml-[0.05em] mr-[0.035em] inline-block h-[0.715em] w-[0.4em] align-baseline"
  >
    <rect x="0" y="0" width="40" height="12" rx="3" />
    <rect x="11.5" y="0" width="17" height="71.5" />
    <rect x="0" y="59.5" width="40" height="12" rx="3" />
  </svg>
);

/** The HasIt logo: the speech-bubble mark to the left of the word. The only place the logo is drawn on the web. */
export const HasItLogo = ({ size = 20, tone = "light", className, wordClassName }: HasItLogoProps) => (
  <span
    role="img"
    aria-label="HasIt"
    style={{ fontSize: size }}
    className={cn(
      "inline-flex items-center gap-[0.38em] font-sans font-extrabold leading-none tracking-[-0.025em]",
      tone === "dark" ? "text-primary-foreground" : "text-foreground",
      className,
    )}
  >
    <img
      src={tone === "dark" ? markOnDark : markOnLight}
      alt=""
      aria-hidden="true"
      width={72}
      height={74}
      className="h-[1.3em] w-auto shrink-0"
    />
    <span aria-hidden="true" className={cn("whitespace-nowrap", wordClassName)}>
      Has
      <LetterI />t
    </span>
  </span>
);
