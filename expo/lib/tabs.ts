import { palette } from "./theme";

// The one list of tabs: the phone layout and the Quick view layout both map over it.
export const tabs = [
  { name: "index", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  { name: "tools", title: "Tools", sf: { default: "hammer", selected: "hammer.fill" }, md: "handyman", web: "handyman" },
] as const;

export const accent = palette.light.brand;
export const accentTint = palette.light.brandTint;
