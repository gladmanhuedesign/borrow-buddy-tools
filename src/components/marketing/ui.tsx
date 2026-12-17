import type { ReactNode } from "react";
import { Link } from "@/lib/router-compat";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { routes, type Faq } from "@/content/marketing";
import headerPhoto from "@/assets/workshop-header.jpg.asset.json";
import sharedPhoto from "@/assets/workshop-shared.jpg.asset.json";
import { MarketingNav } from "./MarketingNav";
import { HandoverArt } from "./illustrations";

export const Wrap = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn("mx-auto w-full max-w-[1200px] px-5 sm:px-6", className)}>{children}</div>
);

/**
 * One public page: the nav, the faded workshop band behind the nav and the page's
 * opening (it fades into the page, no hard edge), the sections and the closing band.
 */
export const MarketingPage = ({ hero, children }: { hero: ReactNode; children?: ReactNode }) => (
  <>
    <header className="absolute inset-x-0 top-0 z-20 pt-[env(safe-area-inset-top)]">
      <Wrap>
        <MarketingNav />
      </Wrap>
    </header>
    <main id="main">
      <div className="relative isolate bg-header pt-[calc(76px+env(safe-area-inset-top))] lg:pt-[calc(86px+env(safe-area-inset-top))]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <img
            src={headerPhoto.url}
            alt=""
            className="h-full w-full select-none object-cover object-[50%_58%] opacity-[0.32] mix-blend-multiply [filter:grayscale(1)_blur(1px)_brightness(1.55)_contrast(0.55)]"
          />
          <div className="header-overlay absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-background/0 via-background/70 to-background" />
        </div>
        {hero}
      </div>
      {children}
      <ClosingBand />
    </main>
  </>
);

export const Kicker = ({ children }: { children: ReactNode }) => (
  <p className="text-sm font-bold text-brand-strong">{children}</p>
);

export const H1 = ({ className, children }: { className?: string; children: ReactNode }) => (
  <h1
    className={cn(
      "mt-3 text-[34px] font-extrabold leading-[1.05] tracking-tight sm:text-[40px] lg:text-[52px]",
      className,
    )}
  >
    {children}
  </h1>
);

export const H2 = ({ className, children }: { className?: string; children: ReactNode }) => (
  <h2 className={cn("text-[28px] font-extrabold leading-[1.08] tracking-tight sm:text-[32px] lg:text-[40px]", className)}>
    {children}
  </h2>
);

export const Lead = ({ className, children }: { className?: string; children: ReactNode }) => (
  <p className={cn("text-[17px] text-ink-soft sm:text-lg", className)}>{children}</p>
);

export const Section = ({
  id,
  white,
  className,
  children,
}: {
  id?: string;
  white?: boolean;
  className?: string;
  children: ReactNode;
}) => (
  <section id={id} className={cn("scroll-mt-6 py-16 lg:py-24", white && "bg-card", className)}>
    <Wrap>{children}</Wrap>
  </section>
);

/** Two columns from 900px up, stacked below. */
export const Split = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn("grid items-center gap-10 min-[900px]:grid-cols-2 min-[900px]:gap-14", className)}>{children}</div>
);

export const CheckList = ({ items, className }: { items: string[]; className?: string }) => (
  <ul className={cn("mt-5 grid gap-3 text-[17px]", className)}>
    {items.map((item) => (
      <li key={item} className="flex gap-3">
        <Check aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-brand" strokeWidth={3} />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

export const NumberDot = ({ n, className }: { n: number; className?: string | undefined }) => (
  <span
    className={cn(
      "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary font-extrabold text-primary-foreground",
      className,
    )}
  >
    {n}
  </span>
);

export const Chip = ({ className, children }: { className?: string; children: ReactNode }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-card px-3 py-1.5 text-[13px] font-bold text-foreground",
      className,
    )}
  >
    {children}
  </span>
);

/** Photo tile in the app's style: the photo fills the tile, an optional white card floats at the bottom. */
export const Tile = ({
  src,
  alt,
  className,
  imgClassName,
  children,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  children?: ReactNode;
}) => (
  <div className={cn("relative overflow-hidden rounded-[28px] bg-secondary shadow-elevated", className)}>
    <img src={src} alt={alt} loading="lazy" className={cn("absolute inset-0 h-full w-full object-cover", imgClassName)} />
    {children}
  </div>
);

export const FloatCard = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn("absolute inset-x-3.5 bottom-3.5 rounded-[18px] bg-card px-3.5 py-3", className)}>{children}</div>
);

/** Marks a mock-up whose names, groups or brands are invented. */
export const ExampleNote = ({ className, children = "Example" }: { className?: string; children?: ReactNode }) => (
  <p className={cn("mt-3 text-[13px] text-ink-soft", className)}>{children}</p>
);

export const FaqList = ({ faqs, openFirst = 1 }: { faqs: Faq[]; openFirst?: number }) => (
  <div className="grid gap-3">
    {faqs.map((faq, i) => (
      <details key={faq.question} open={i < openFirst} className="group rounded-[20px] bg-card px-5 shadow-card sm:px-6">
        <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-4 text-[17px] font-bold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          {faq.question}
          <span aria-hidden="true" className="text-[22px] leading-none text-brand group-open:hidden">+</span>
          <span aria-hidden="true" className="hidden text-[22px] leading-none text-brand group-open:inline">–</span>
        </summary>
        <p className="pb-5 text-ink-soft">{faq.answer}</p>
      </details>
    ))}
  </div>
);

export const TextLink = ({ to, className, children }: { to: string; className?: string; children: ReactNode }) => (
  <Link
    to={to}
    className={cn(
      "inline-flex min-h-11 items-center rounded-lg font-bold text-brand-strong underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
      className,
    )}
  >
    {children}
  </Link>
);

/** Large call-to-action buttons used in page openings. */
export const CtaButton = ({
  to,
  variant = "default",
  className,
  children,
}: {
  to: string;
  variant?: "default" | "outline" | "secondary" | "action";
  className?: string;
  children: ReactNode;
}) => (
  <Button asChild variant={variant} className={cn("h-[52px] rounded-2xl px-6 text-base font-bold", className)}>
    <Link to={to}>{children}</Link>
  </Button>
);

/** The dark closing band shown at the end of every marketing page. */
export const ClosingBand = () => (
  <section className="py-16 lg:py-24">
    <Wrap>
      <div className="relative isolate grid items-center gap-10 overflow-hidden rounded-[28px] bg-primary px-6 py-12 text-primary-foreground sm:rounded-[36px] sm:px-10 min-[900px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] min-[900px]:px-14 min-[900px]:py-16">
        <img
          src={sharedPhoto.url}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="absolute inset-0 -z-10 h-full w-full object-cover opacity-35 [filter:grayscale(1)_brightness(0.5)]"
        />
        <div>
          <H2>Start with the tools you already own.</H2>
          <p className="mt-4 max-w-[520px] text-lg text-primary-foreground/85">
            Snap a few photos, invite the people next door, and you'll always know where your ladder went.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <CtaButton to={routes.register} variant="action">
              Start a group, it's free
            </CtaButton>
            <CtaButton
              to={routes.howItWorks}
              className="bg-primary-foreground/15 text-primary-foreground hover:bg-primary-foreground/25"
            >
              See how it works
            </CtaButton>
          </div>
        </div>
        <HandoverArt className="hidden max-w-[320px] text-primary-foreground opacity-90 min-[900px]:block" />
      </div>
    </Wrap>
  </section>
);
