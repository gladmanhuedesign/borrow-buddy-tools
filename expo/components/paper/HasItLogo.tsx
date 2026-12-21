import { Image } from "expo-image";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";

type HasItLogoProps = {
  /** Font size of the word; the mark scales with it. */
  size?: number;
  /** "light" for light backgrounds (green mark, ink word), "dark" for dark ones (light green mark, white word). */
  tone?: "light" | "dark";
  className?: string;
};

const marks = {
  light: require("@/assets/hasit-mark.png"),
  dark: require("@/assets/hasit-mark-on-dark.png"),
};

/**
 * The HasIt logo: the speech-bubble mark to the left of the word. The capital I is drawn, not typed,
 * because in Plus Jakarta Sans it looks like a lowercase l. Same proportions as the web logo.
 */
export function HasItLogo({ size = 20, tone = "light", className }: HasItLogoProps) {
  const ink = tone === "dark" ? "bg-primary-foreground" : "bg-foreground";
  const word = cn("font-jk-extrabold", tone === "dark" ? "text-primary-foreground" : "text-foreground");
  const type = { fontSize: size, lineHeight: size * 1.2, letterSpacing: size * -0.025 };
  const bar = { left: 0, width: size * 0.4, height: size * 0.12, borderRadius: size * 0.03 };
  const markHeight = size * 1.3;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="HasIt"
      className={cn("flex-row items-center self-start", className)}
      style={{ gap: size * 0.38 }}
    >
      <Image
        source={marks[tone]}
        accessible={false}
        contentFit="contain"
        style={{ height: markHeight, width: (markHeight * 72) / 74 }}
      />
      <View className="flex-row items-baseline">
        <Text className={word} style={type}>
          Has
        </Text>
        <View style={{ width: size * 0.4, height: size * 0.715, marginLeft: size * 0.05, marginRight: size * 0.035 }}>
          <View className={cn("absolute", ink)} style={{ ...bar, top: 0 }} />
          <View
            className={cn("absolute", ink)}
            style={{ top: 0, bottom: 0, left: size * 0.115, width: size * 0.17 }}
          />
          <View className={cn("absolute", ink)} style={{ ...bar, bottom: 0 }} />
        </View>
        <Text className={word} style={type}>
          t
        </Text>
      </View>
    </View>
  );
}
