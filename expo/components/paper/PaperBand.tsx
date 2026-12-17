import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { useMe } from "@/lib/me";

import { Avatar } from "./Avatar";
import { useThemeColors, withAlpha } from "@/lib/theme";

type PaperBandProps = { kicker: string; title: string; subtitle?: string };

/**
 * The shared Paper band header: a light, faded workshop photo behind the page title,
 * fading into the page with no hard edge.
 */
export function PaperBand({ kicker, title, subtitle }: PaperBandProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { me } = useMe();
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
      <View className="px-margin pb-group pt-group">
        <View className="flex-row items-center justify-between gap-item">
          <Text className="flex-1 font-jk-medium text-[15px] text-muted-foreground">{kicker}</Text>
          <Pressable
            onPress={() => router.push("/profile")}
            accessibilityRole="button"
            accessibilityLabel="My profile"
            className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-70"
          >
            <Avatar name={me?.displayName ?? "Me"} size={40} />
          </Pressable>
        </View>
        <Text accessibilityRole="header" className="mt-inline font-jk-extrabold text-[34px] leading-[40px] text-foreground">
          {title}
        </Text>
        {subtitle ? <Text className="mt-stack text-[15px] leading-[21px] text-muted-foreground">{subtitle}</Text> : null}
      </View>
    </View>
  );
}
