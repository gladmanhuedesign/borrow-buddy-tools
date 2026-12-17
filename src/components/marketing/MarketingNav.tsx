import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "@/lib/router-compat";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { navLinks, routes } from "@/content/marketing";
import { LogoMark } from "./illustrations";

export const Logo = ({ className }: { className?: string }) => (
  <Link
    to={routes.home}
    className={cn(
      "flex min-h-11 items-center gap-2 rounded-lg text-xl font-extrabold text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
      className,
    )}
  >
    <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-primary">
      <LogoMark className="h-4 w-4 text-primary-foreground" />
    </span>
    Borrow Buddy
  </Link>
);

/** Public site navigation: a white pill of links on wide screens, a menu on narrow ones. */
export const MarketingNav = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Close the menu after moving to another page, and on Escape.
  useEffect(() => setOpen(false), [location.pathname, location.hash]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="relative">
      <div className="flex items-center gap-3 py-4 lg:gap-5 lg:py-5">
        <Logo />

        <nav aria-label="Main" className="hidden rounded-full bg-card p-1 shadow-card lg:flex">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              className={({ isActive }) =>
                cn(
                  "flex h-11 items-center rounded-full px-4 text-sm font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  isActive ? "bg-primary font-bold text-primary-foreground" : "text-ink-soft hover:bg-secondary",
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex-1" />

        <Link
          to={routes.login}
          className="hidden min-h-11 items-center rounded-lg px-2 font-bold text-foreground hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring lg:flex"
        >
          Log in
        </Link>
        <Button asChild className="hidden h-[46px] rounded-2xl px-5 font-bold sm:inline-flex">
          <Link to={routes.register}>Start a group</Link>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-11 w-11 shrink-0 rounded-full lg:hidden"
          aria-expanded={open}
          aria-controls="marketing-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {open && (
        <nav
          id="marketing-menu"
          aria-label="Main"
          className="absolute inset-x-0 top-full z-30 flex flex-col gap-1 rounded-3xl bg-card p-3 shadow-elevated lg:hidden"
        >
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              className={({ isActive }) =>
                cn(
                  "flex min-h-12 items-center rounded-2xl px-4 text-base font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  isActive ? "bg-primary font-bold text-primary-foreground" : "text-foreground hover:bg-secondary",
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
          <Link
            to={routes.login}
            className="flex min-h-12 items-center rounded-2xl px-4 text-base font-semibold text-foreground hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            Log in
          </Link>
          <Button asChild className="mt-1 h-12 rounded-2xl font-bold">
            <Link to={routes.register}>Start a group</Link>
          </Button>
        </nav>
      )}
    </div>
  );
};
