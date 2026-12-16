import { cn } from "@/lib/utils";
import headerPhoto from "@/assets/workshop-header.jpg.asset.json";
import TopHeader from "./TopHeader";
import type { PageHeaderContent } from "./page-header-context";

type PageHeaderProps = PageHeaderContent & {
  /** "home" is the taller dashboard header, "inner" every other page */
  size?: "home" | "inner";
  showNav?: boolean;
};

/**
 * Shared "paper band" header: faded workshop photo texture behind the nav row,
 * a kicker line, the page title and an optional subtitle.
 */
const PageHeader = ({ kicker, title, subtitle, size = "inner", showNav = true }: PageHeaderProps) => (
  <header className="relative isolate overflow-hidden bg-header pt-[env(safe-area-inset-top)]">
    <img
      src={headerPhoto.url}
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full select-none object-cover object-[50%_58%] opacity-[0.32] mix-blend-multiply [filter:grayscale(1)_blur(1px)_brightness(1.55)_contrast(0.55)]"
    />
    <div aria-hidden="true" className="header-overlay pointer-events-none absolute inset-0 -z-10" />
    {/* Fades the band into the page background instead of ending on a hard edge */}
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-28 bg-gradient-to-b from-background/0 via-background/70 to-background" />

    <div
      className={cn(
        "container mx-auto flex flex-col px-4 pb-6 pt-4 md:pb-8",
        size === "home" ? "min-h-[200px] md:min-h-[300px]" : "min-h-[170px] md:min-h-[230px]"
      )}
    >
      {showNav && <TopHeader />}
      <div className="mt-auto pt-6">
        {kicker && <p className="mb-1.5 text-sm font-medium text-muted-foreground">{kicker}</p>}
        <h1 className="line-clamp-2 pb-[0.12em] text-[30px] font-extrabold leading-[1.05] tracking-tight text-foreground sm:text-[38px] lg:text-[44px]">
          {title}
        </h1>
        {subtitle && <p className="mt-2.5 line-clamp-1 max-w-xl text-[15px] text-muted-foreground md:text-base">{subtitle}</p>}
      </div>
    </div>
  </header>
);

export default PageHeader;
