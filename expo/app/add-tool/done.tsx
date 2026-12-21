import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CalmIn } from "@/components/motion/CalmIn";
import { CheckDraw } from "@/components/motion/CheckDraw";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { toolsWord } from "@/lib/add-tool";
import { useDraftItems } from "@/lib/drafts";
import { readable } from "@/lib/layout";
import { PARTS, settleDelay } from "@/lib/motion-timings";
import { useToastClearance } from "@/lib/toast-clearance";
import { symbolProps } from "@/lib/symbols";
import { depth, useThemeColors } from "@/lib/theme";

/** The end of a batch: how many tools were added, and what was kept as a draft. */
export default function DoneScreen() {
  const { batch } = useLocalSearchParams<{ batch: string }>();
  const insets = useSafeAreaInsets();
  // Toasts sit above the buttons pinned to the bottom.
  useToastClearance(116);
  const colors = useThemeColors();
  const items = useDraftItems(batch);
  const saved = items.filter((item) => item.outcome === "saved");
  const skipped = items.filter((item) => item.outcome === "skipped").length;

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 32, paddingHorizontal: 20, paddingBottom: 24 }} style={readable}>
        <View className="h-[56px] w-[56px] items-center justify-center rounded-full bg-brand-soft">
          <CheckDraw size={30} color={colors.brandDeep} delay={PARTS.toolAdded.check[0]} length={PARTS.toolAdded.check[1]} play={saved.length > 0} />
        </View>
        <Text accessibilityRole="header" className="mt-inset font-jk-extrabold text-[34px] leading-[40px]">
          {saved.length === 0 ? "Nothing added yet" : `${toolsWord(saved.length)} added`}
        </Text>
        {skipped > 0 ? (
          <Text className="mt-stack text-[17px] leading-[24px] text-muted-foreground">
            {`${skipped} skipped · kept as ${skipped === 1 ? "a draft" : "drafts"} in My Tools`}
          </Text>
        ) : null}
        <View className="mt-group flex-row flex-wrap gap-item">
          {saved.map((item, index) => {
            const uri = item.localUri ?? item.draft?.photoUrl ?? null;
            return (
              <CalmIn
                key={item.key}
                testID="added-tool"
                kind="pop"
                delay={settleDelay(index, saved.length)}
                length={PARTS.toolAdded.settle[1]}
                className="w-[30%] gap-stack"
              >
                <View>
                <View className="aspect-square overflow-hidden rounded-card bg-secondary" style={depth.card}>
                  {uri ? (
                    <Image source={{ uri }} contentFit="cover" style={{ width: "100%", height: "100%" }} accessible={false} />
                  ) : (
                    <View className="flex-1 items-center justify-center">
                      <SymbolView {...symbolProps("camera")} size={22} tintColor={colors.mutedForeground} />
                    </View>
                  )}
                </View>
                  <CalmIn
                    kind="pop"
                    delay={PARTS.toolAdded.badge[0]}
                    length={PARTS.toolAdded.badge[1]}
                    className="absolute -right-[4px] -top-[4px] h-[22px] w-[22px] items-center justify-center rounded-full bg-brand"
                  >
                    <SymbolView {...symbolProps("checkmark")} size={13} tintColor={colors.brandForeground} />
                  </CalmIn>
                </View>
                <Text className="font-jk-semibold text-[13px] leading-[18px]" numberOfLines={2}>
                  {item.savedName ?? "Tool"}
                </Text>
              </CalmIn>
            );
          })}
        </View>
      </ScrollView>
      <View className="gap-stack px-margin pt-item" style={{ paddingBottom: insets.bottom + 12 }}>
        <Button onPress={() => router.dismissTo("/(tabs)/tools")}>See my tools</Button>
        <Button variant="tinted" onPress={() => router.replace("/add-tool")}>
          Add more
        </Button>
      </View>
    </View>
  );
}
