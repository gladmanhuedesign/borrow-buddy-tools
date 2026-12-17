import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { useThemeColors, withAlpha } from "@/lib/theme";

type PaperBandProps = { kicker: string; title: string; subtitle?: string };

/**
 * The shared Paper band header: a light, faded workshop photo behind the page title,
 * fading into the page with no hard edge.
 */
export function PaperBand({ kicker, title, subtitle }: PaperBandProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <View className="bg-band" style={{ paddingTop: insets.top }}>
      <Image
        source={require("../../assets/workshop-band.jpg")}
        contentFit="cover"
        contentPosition={{ left: "50%", top: "58%" }}
        style={StyleSheet.absoluteFill}
        accessible={false}
      />
      <LinearGradient
        colors={[withAlpha(colors.band, 0.92), withAlpha(colors.band, 0.55), withAlpha(colors.band, 0.2)]}
        locations={[0, 0.55, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[withAlpha(colors.background, 0), colors.background]}
        style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 72 }}
      />
      <View className="px-margin pb-group pt-pause">
        <Text className="font-jk-medium text-[15px] text-muted-foreground">{kicker}</Text>
        <Text accessibilityRole="header" className="mt-inline font-jk-extrabold text-[34px] leading-[40px] text-foreground">
          {title}
        </Text>
        {subtitle ? <Text className="mt-stack text-[15px] leading-[21px] text-muted-foreground">{subtitle}</Text> : null}
      </View>
    </View>
  );
}
