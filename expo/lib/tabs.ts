import type { TabAction } from "@/components/tab-action-shared";

import { palette } from "./theme";

// The one list of tabs: the phone layout and the Quick view layout both map over it.
export const tabs = [
  { name: "index", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  { name: "tools", title: "Tools", sf: { default: "hammer", selected: "hammer.fill" }, md: "handyman", web: "handyman" },
  { name: "groups", title: "Groups", sf: { default: "person.2", selected: "person.2.fill" }, md: "group", web: "group" },
  { name: "projects", title: "Projects", sf: { default: "checklist", selected: "checklist" }, md: "checklist", web: "checklist" },
  { name: "requests", title: "Requests", sf: { default: "tray", selected: "tray.fill" }, md: "inbox", web: "inbox" },
] as const;

export const accent = palette.light.brand;
export const accentTint = palette.light.brandTint;

/** The app's main create action, beside the tab bar on every platform: opens the "Add tools" sheet. */
export const tabAction: TabAction = { title: "Snap a tool", sf: "plus", md: "add", web: "add", href: "/add-tool" };
