import { useEffect } from "react";
import { Outlet, useLocation } from "@/lib/router-compat";
import { MarketingFooter } from "./MarketingFooter";

/** Shell for the public marketing pages: each page brings its own header band, the footer is shared. */
const MarketingLayout = () => {
  const { pathname, hash } = useLocation();

  // New page: start at the top. Link to a section: bring that section into view.
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-card focus:px-4 focus:py-3 focus:font-bold focus:shadow-elevated"
      >
        Skip to content
      </a>
      <Outlet />
      <MarketingFooter />
    </div>
  );
};

export default MarketingLayout;
