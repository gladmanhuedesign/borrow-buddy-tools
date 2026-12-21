import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// HasIt's idea: the tool's photo is the tile, with a white paper label floating on it ("Paper band").
// Type: Plus Jakarta Sans 400-800. Motion verb: set down.
// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f6f7f3",
    foreground: "#1f2a24",
    card: "#ffffff",
    cardForeground: "#1f2a24",
    primary: "#1f2a24",
    primaryForeground: "#ffffff",
    secondary: "#e9eee8",
    secondaryForeground: "#1f2a24",
    muted: "#e9eee8",
    mutedForeground: "#5a6660",
    destructive: "#a1251b",
    destructiveForeground: "#ffffff",
    border: "#dee0dc",
    input: "#e9eee8",
    brand: "#2f7d5b",
    brandForeground: "#ffffff",
    brandTint: "#ddebe3",
    dangerSoft: "#fde4e1",
    warning: "#7a4f00",
    warningSoft: "#fff4d6",
    amber: "#b7791f",
    amberSoft: "#fbf1de",
    brandSoft: "#e4f1ea",
    brandDeep: "#22573f",
    band: "#fbfbf8",
  },
  dark: {
    background: "#121714",
    foreground: "#f0f3ee",
    card: "#1c231f",
    cardForeground: "#f0f3ee",
    primary: "#f0f3ee",
    primaryForeground: "#121714",
    secondary: "#28302b",
    secondaryForeground: "#f0f3ee",
    muted: "#28302b",
    mutedForeground: "#a3ada6",
    destructive: "#ff8a80",
    destructiveForeground: "#280805",
    border: "#343c37",
    input: "#28302b",
    brand: "#5fbf92",
    brandForeground: "#121714",
    brandTint: "#23382e",
    dangerSoft: "#461814",
    warning: "#f5c86e",
    warningSoft: "#42320c",
    amber: "#f5c86e",
    amberSoft: "#42320c",
    brandSoft: "#23382e",
    brandDeep: "#8fd6b2",
    band: "#161c19",
  },
} as const;

// Depth styles: the soft card shadow and the lifted photo tile, as on the web app.
export const depth = {
  card: { boxShadow: "0 1px 2px rgba(31,42,36,0.08)" },
  elevated: { boxShadow: "0 18px 40px rgba(0,0,0,0.12)" },
} as const;

/** A theme hex colour with an alpha, for gradients and scrims. */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export type ColorScheme = keyof typeof palette;
export type ThemeColors = { [K in keyof (typeof palette)["light"]]: string };

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
