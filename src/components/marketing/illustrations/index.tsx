import type { ReactNode, SVGProps } from "react";
import { cn } from "@/lib/utils";

type IllustrationProps = Omit<SVGProps<SVGSVGElement>, "viewBox" | "children">;

/** Shared frame for the marketing line drawings: ink outline, soft green fills. Decorative. */
const Line = ({
  viewBox,
  className,
  children,
  ...props
}: IllustrationProps & { viewBox: string; children: ReactNode }) => (
  <svg
    aria-hidden="true"
    focusable="false"
    viewBox={viewBox}
    fill="none"
    stroke="currentColor"
    strokeWidth={2.2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={cn("block w-full text-foreground", className)}
    {...props}
  >
    {children}
  </svg>
);

const tint = "hsl(var(--brand))";

export const CameraArt = (p: IllustrationProps) => (
  <Line viewBox="0 0 200 180" {...p}>
    <path d="M30 60h36l12-18h44l12 18h36v90H30z" />
    <circle cx="100" cy="104" r="30" fill={tint} fillOpacity={0.16} />
    <circle cx="100" cy="104" r="14" />
    <path d="M150 76h8" />
  </Line>
);

export const SparkArt = (p: IllustrationProps) => (
  <Line viewBox="0 0 120 140" {...p}>
    <path d="M60 20v30M60 90v30M20 70h30M90 70h30M32 42l16 16M72 82l16 16M88 42L72 58M48 82L32 98" />
  </Line>
);

export const HousesArt = (p: IllustrationProps) => (
  <Line viewBox="0 0 330 170" {...p}>
    <path d="M20 160V90l50-40 50 40v70" />
    <path d="M120 160V100l40-32 40 32v60" />
    <path d="M200 160V84l56-44 56 44v76" />
    <rect x="50" y="112" width="24" height="48" fill={tint} fillOpacity={0.18} />
    <rect x="146" y="118" width="22" height="22" />
    <rect x="236" y="104" width="40" height="30" />
    <path d="M256 104v30M236 119h40" />
    <path d="M10 160h310" />
    <path d="M90 160c6-20 22-26 34-20" strokeDasharray="2 7" />
    <path d="M180 160c8-24 26-30 42-24" strokeDasharray="2 7" />
  </Line>
);

export const HandoverArt = (p: IllustrationProps) => (
  <Line viewBox="0 0 320 170" {...p}>
    <path d="M20 150c30-10 50-12 70-30l30-26c8-7 20 1 14 10l-18 24" />
    <path d="M300 150c-30-10-50-14-70-34l-26-22c-8-7-20 2-13 10l22 26" />
    <path d="M120 100h80v34a10 10 0 0 1-10 10h-60a10 10 0 0 1-10-10z" fill={tint} fillOpacity={0.16} />
    <path d="M140 100V86a10 10 0 0 1 10-10h20a10 10 0 0 1 10 10v14" />
    <path d="M150 120h20" />
  </Line>
);

export const ShieldArt = (p: IllustrationProps) => (
  <Line viewBox="0 0 180 190" {...p}>
    <path d="M90 20l60 22v50c0 40-28 66-60 80-32-14-60-40-60-80V42z" fill={tint} fillOpacity={0.14} />
    <path d="M62 96l20 20 38-42" />
  </Line>
);

export const HiddenEyeArt = (p: IllustrationProps) => (
  <Line viewBox="0 0 180 180" {...p}>
    <path d="M20 90c30-44 110-44 140 0-30 44-110 44-140 0z" />
    <circle cx="90" cy="90" r="22" fill={tint} fillOpacity={0.18} />
    <path d="M30 150L150 30" />
  </Line>
);

export const WrenchArt = (p: IllustrationProps) => (
  <Line viewBox="0 0 180 200" {...p}>
    <g transform="rotate(-40 90 100)">
      <rect x="80" y="70" width="20" height="110" rx="10" />
      <path
        d="M72 76c-14-6-22-20-20-36 2-12 10-20 18-24v26h20V16c8 4 16 12 18 24 2 16-6 30-20 36z"
        fill={tint}
        fillOpacity={0.16}
      />
      <circle cx="90" cy="164" r="5" />
    </g>
  </Line>
);

export const DrillArt = (p: IllustrationProps) => (
  <Line viewBox="0 0 260 210" {...p}>
    <path d="M40 60h110a18 18 0 0 1 18 18v6a18 18 0 0 1-18 18H96l-10 70a10 10 0 0 1-10 9H62a8 8 0 0 1-8-9l10-70H40a12 12 0 0 1-12-12V72a12 12 0 0 1 12-12z" />
    <path d="M168 76h22M190 70v20M190 80h46" />
    <path d="M200 74l6 12M212 74l6 12M224 74l6 12" />
    <rect x="52" y="168" width="42" height="26" rx="6" fill={tint} fillOpacity={0.18} />
    <path d="M60 112h30M64 126h22" />
    <circle cx="58" cy="81" r="5" />
  </Line>
);

export const HammerArt = (p: IllustrationProps) => (
  <Line viewBox="0 0 170 210" {...p}>
    <path
      d="M30 40h70l14 10v16l-14 10H62l-6-8H30a10 10 0 0 1-10-10v-8a10 10 0 0 1 10-10z"
      fill={tint}
      fillOpacity={0.15}
    />
    <path d="M114 50c18-2 30 4 38 14" />
    <path d="M66 76l10 120a8 8 0 0 0 8 7h2a8 8 0 0 0 8-8l-6-119" />
    <path d="M74 150h20" />
  </Line>
);

export const SawArt = (p: IllustrationProps) => (
  <Line viewBox="0 0 240 140" {...p}>
    <path d="M30 70h150l20 40H30z" />
    <path d="M30 110l8 10 8-10 8 10 8-10 8 10 8-10 8 10 8-10 8 10 8-10 8 10 8-10 8 10 8-10 8 10 8-10 8 10 8-10" />
    <path d="M180 70c0-24 30-30 44-18 10 8 10 26-2 34l-22 24" fill={tint} fillOpacity={0.15} />
    <path d="M196 62c8-6 18-4 20 4" />
  </Line>
);

export const ChecklistArt = (p: IllustrationProps) => (
  <Line viewBox="0 0 190 200" {...p}>
    <rect x="30" y="20" width="130" height="160" rx="10" />
    <path d="M60 20v-6h70v6" />
    <path d="M52 62l8 8 14-16M86 64h50M52 102l8 8 14-16M86 104h50M52 142h22M86 144h50" />
    <circle cx="63" cy="143" r="8" fill={tint} fillOpacity={0.18} />
  </Line>
);

/** The small wrench mark used in the Borrow Buddy logo. */
export const LogoMark = (p: IllustrationProps) => (
  <Line viewBox="0 0 24 24" strokeWidth={2.4} strokeLinejoin="miter" {...p}>
    <path d="M4 20l9-9M13 11a5 5 0 1 0 6-7l-3 3-3-1-1-3 3-3a5 5 0 0 0-7 6" />
  </Line>
);
