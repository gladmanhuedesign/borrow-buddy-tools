import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { Photo } from "@/lib/photos";
import { symbolProps } from "@/lib/symbols";
import { depth, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type PhotoTileProps = {
  title: string;
  photo: Photo | null;
  onPress?: () => void;
  accessibilityLabel?: string;
  topLeft?: ReactNode;
  topRight?: ReactNode;
  /** Shown left of the text in the white card, such as a person's avatar. */
  leading?: ReactNode;
  /** Detail lines under the title. */
  children?: ReactNode;
  /** Buttons, full width under the text. */
  actions?: ReactNode;
  size?: "normal" | "large";
};

/**
 * The shared Paper band tile: the photo is the whole tile and a white card floats on it at the bottom.
 * Without a photo the tile is the muted surface with "No photo yet".
 */
export function PhotoTile({
  title,
  photo,
  onPress,
  accessibilityLabel,
  topLeft,
  topRight,
  leading,
  children,
  actions,
  size = "normal",
}: PhotoTileProps) {
  const colors = useThemeColors();
  return (
    <View className="rounded-card" style={depth.elevated}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={accessibilityLabel ?? title}
        className={cn(
          "justify-between gap-item overflow-hidden rounded-card bg-secondary p-item active:opacity-90",
          size === "large" ? "min-h-[280px]" : "min-h-[300px]",
        )}
      >
        {photo ? <Image source={photo} contentFit="cover" transition={200} style={StyleSheet.absoluteFill} /> : null}

        <View className="flex-row items-start justify-between gap-stack">
          <View className="items-start gap-stack">
            {topLeft}
            {photo ? null : (
              <View className="flex-row items-center gap-[6px] pl-inline">
                <SymbolView {...symbolProps("camera")} size={16} tintColor={colors.mutedForeground} />
                <Text className="font-jk-medium text-[15px] text-muted-foreground">No photo yet</Text>
              </View>
            )}
          </View>
          <View className="items-end gap-stack">{topRight}</View>
        </View>

        <View className="gap-item rounded-[18px] bg-card p-[14px]" style={depth.card}>
          <View className="flex-row items-center gap-item">
            {leading}
            <View className="flex-1 gap-[6px]">
              <Text
                className={cn(
                  "text-card-foreground",
                  size === "large" ? "font-jk-extrabold text-[20px] leading-[25px]" : "font-jk-bold text-[17px] leading-[22px]",
                )}
              >
                {title}
              </Text>
              {children}
            </View>
          </View>
          {actions}
        </View>
      </Pressable>
    </View>
  );
}
