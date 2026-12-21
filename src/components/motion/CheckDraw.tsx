import type { CSSProperties } from "react";

/** A check mark that draws itself. */
export const CheckDraw = ({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5 12.5l4.5 4.5L19 7.5"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={24}
      strokeDasharray={24}
      className="calm-draw"
      style={style}
    />
  </svg>
);
