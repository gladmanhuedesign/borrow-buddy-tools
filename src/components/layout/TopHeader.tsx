import { Link, useLocation } from "@/lib/router-compat";
import { useAuth } from "@/contexts/AuthContext";
import { Camera, Menu, User, Settings, HelpCircle, LogOut } from "lucide-react";
import { HasItLogo } from "@/components/brand/HasItLogo";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useProfile } from "@/hooks/useProfile";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NotificationDropdown } from "@/components/notifications/NotificationDropdown";
import { SearchInput } from "@/components/search/SearchInput";
import { MobileSearchDialog } from "@/components/search/MobileSearchDialog";
import { cn } from "@/lib/utils";
import { useAddTools } from "@/components/add-tool/AddToolsSheet";

const navLinks = [
  { label: "Home", href: "/dashboard" },
  { label: "My Tools", href: "/tools" },
  { label: "Projects", href: "/projects" },
  { label: "Groups", href: "/groups" },
  { label: "Requests", href: "/requests" },
];

const focusRing =
  "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-header";

/** The nav row shown inside the shared page header. */
const TopHeader = () => {
  const { open: openAddTools } = useAddTools();
  const { currentUser, logout } = useAuth();
  const { profile } = useProfile();
  const { pathname } = useLocation();

  const accountMenu = (
    <DropdownMenuContent align="end" className="w-56">
      <DropdownMenuLabel>
        <div className="flex flex-col space-y-1">
          <p className="text-sm font-semibold leading-none">{currentUser?.displayName}</p>
          <p className="text-xs leading-none text-muted-foreground">{currentUser?.email}</p>
        </div>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem asChild>
        <Link to="/profile" className="flex items-center">
          <User className="mr-2 h-4 w-4" />
          <span>Profile</span>
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem asChild>
        <Link to="/settings" className="flex items-center">
          <Settings className="mr-2 h-4 w-4" />
          <span>Settings</span>
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem asChild>
        <Link to="/help" className="flex items-center">
          <HelpCircle className="mr-2 h-4 w-4" />
          <span>Help</span>
        </Link>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={logout}>
        <LogOut className="mr-2 h-4 w-4" />
        <span>Sign Out</span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  );

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-4">
        <Link
          to="/dashboard"
          className={cn("flex min-h-11 shrink-0 items-center gap-2 rounded-full font-extrabold text-foreground", focusRing)}
        >
          <HasItLogo size={20} wordClassName="md:hidden lg:inline" />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 rounded-full bg-card p-1.5 shadow-card md:flex">
          {navLinks.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                to={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors",
                  focusRing,
                  active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <div className="hidden w-56 xl:block">
          <SearchInput />
        </div>
        <MobileSearchDialog />
        <NotificationDropdown />

        <button
          type="button"
          onClick={openAddTools}
          aria-label="Snap a tool"
          className={cn(
            "flex h-11 items-center gap-2 rounded-full bg-brand p-1.5 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-strong sm:pr-4",
            focusRing
          )}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
            <Camera className="h-4 w-4" />
          </span>
          <span className="hidden whitespace-nowrap sm:inline">Snap a tool</span>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Account menu"
              className={cn("hidden h-11 w-11 items-center justify-center rounded-full md:flex", focusRing)}
            >
              <UserAvatar displayName={currentUser?.displayName || "User"} avatarUrl={profile?.avatar_url} size="md" />
            </button>
          </DropdownMenuTrigger>
          {accountMenu}
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Menu"
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-full bg-card text-foreground shadow-card md:hidden",
                focusRing
              )}
            >
              <Menu className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>
          {accountMenu}
        </DropdownMenu>
      </div>
    </div>
  );
};

export default TopHeader;
