import { useState } from "react";
import { Outlet, useLocation } from "@/lib/router-compat";
import MobileNavigation from "./MobileNavigation";
import PageHeader from "./PageHeader";
import { AddToolsProvider } from "@/components/add-tool/AddToolsSheet";
import { PageHeaderContext, todayKicker, type PageHeaderContent } from "./page-header-context";

const sectionTitles: [string, string][] = [
  ["/dashboard", "Home"],
  ["/tools", "My Tools"],
  ["/projects", "Projects"],
  ["/groups", "Groups"],
  ["/requests", "Requests"],
  ["/search", "Search"],
  ["/profile", "Profile"],
  ["/settings", "Settings"],
  ["/help", "Help"],
];

const defaultHeader = (pathname: string): PageHeaderContent => {
  const match = sectionTitles.find(([path]) => pathname === path || pathname.startsWith(`${path}/`));
  return { kicker: todayKicker(), title: match ? match[1] : "HasIt" };
};

const Layout = () => {
  const { pathname } = useLocation();
  const [header, setHeader] = useState<PageHeaderContent | null>(null);

  return (
    <PageHeaderContext.Provider value={setHeader}>
      <AddToolsProvider>
      <div className="relative min-h-screen">
        <PageHeader {...(header ?? defaultHeader(pathname))} size={pathname === "/dashboard" ? "home" : "inner"} />
        <main
          className="container mx-auto px-4 pt-7"
          style={{ paddingBottom: "calc(6rem + env(safe-area-inset-bottom))" }}
        >
          <Outlet />
        </main>
        <MobileNavigation />
      </div>
      </AddToolsProvider>
    </PageHeaderContext.Provider>
  );
};

export default Layout;
