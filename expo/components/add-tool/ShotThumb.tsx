import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, View } from "react-native";

import { type DraftItem, isChecking } from "@/lib/drafts";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** A small square photo with where it is: being checked, checked, or not readable. */
export function ShotThumb({ item, size = 64 }: { item: DraftItem; size?: number }) {
  const colors = useThemeColors();
  const uri = item.localUri ?? item.draft?.photoUrl ?? null;
  const pending = isChecking(item);
  const bad = item.stage === "failed" || item.stage === "error";
  const label = pending ? "Being checked" : bad ? "Could not be read" : item.stage === "unsure" ? "Not sure" : "Checked";
  return (
    <View
      testID="shot-thumb"
      accessibilityLabel={`Photo. ${label}`}
      className="overflow-hidden rounded-control bg-secondary"
      style={{ width: size, height: size }}
    >
      {uri ? (
        <Image source={{ uri }} contentFit="cover" style={{ width: size, height: size }} accessible={false} />
      ) : (
        <View className="flex-1 items-center justify-center">
          <SymbolView {...symbolProps("camera")} size={22} tintColor={colors.mutedForeground} />
        </View>
      )}
      <View
        className="absolute bottom-[4px] right-[4px] h-[22px] w-[22px] items-center justify-center rounded-full"
        style={{ backgroundColor: pending ? colors.card : bad || item.stage === "unsure" ? colors.amberSoft : colors.brand }}
      >
        {pending ? (
          <ActivityIndicator size="small" color={colors.brand} style={{ transform: [{ scale: 0.6 }] }} />
        ) : bad || item.stage === "unsure" ? (
          <SymbolView {...symbolProps("exclamationmark.triangle")} size={13} tintColor={colors.amber} />
        ) : (
          <SymbolView {...symbolProps("checkmark")} size={13} tintColor={colors.brandForeground} />
        )}
      </View>
    </View>
  );
}
