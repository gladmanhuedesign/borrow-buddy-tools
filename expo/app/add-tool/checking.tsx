import { router, useLocalSearchParams } from "expo-router";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FlowHeader } from "@/components/add-tool/FlowHeader";
import { ShotThumb } from "@/components/add-tool/ShotThumb";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { photosWord, readyCount } from "@/lib/add-tool";
import { type DraftItem, isChecking, useDraftItems } from "@/lib/drafts";
import { readable } from "@/lib/layout";
import { useToastClearance } from "@/lib/toast-clearance";
import { Camera } from "@/lib/native-photo";
import { depth } from "@/lib/theme";

function Row({ item }: { item: DraftItem }) {
  const pending = isChecking(item);
  const draft = item.draft;
  return (
    <View className="flex-row items-center gap-item rounded-card bg-card p-item" style={depth.card}>
      <ShotThumb item={item} size={56} />
      <View className="flex-1 gap-inline">
        {pending ? (
          <>
            <View className="h-[16px] w-3/5 rounded-full bg-muted" />
            <View className="h-[12px] w-2/5 rounded-full bg-muted" />
          </>
        ) : item.stage === "failed" || item.stage === "error" ? (
          <Text className="text-[15px] text-warning">Couldn't read this photo</Text>
        ) : item.stage === "unsure" ? (
          <Text className="text-[15px] text-warning">Not sure what this is</Text>
        ) : (
          <>
            <Text className="font-jk-bold text-[17px]" numberOfLines={1}>
              {draft?.name ?? "Tool"}
            </Text>
            {draft?.brand ? (
              <Text className="text-[15px] text-muted-foreground" numberOfLines={1}>
                {draft.brand}
              </Text>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

/** "Checking 5 photos": three are checked at a time, and review can start as soon as the first is ready. */
export default function CheckingScreen() {
  const { batch } = useLocalSearchParams<{ batch: string }>();
  const insets = useSafeAreaInsets();
  // Toasts sit above the buttons pinned to the bottom.
  useToastClearance(68);
  const items = useDraftItems(batch).filter((item) => item.outcome === "open");
  const ready = readyCount(items);
  const done = items.filter((item) => !isChecking(item)).length;

  return (
    <View className="flex-1 bg-background">
      <FlowHeader title="Add tools" onBack={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/tools"))} />
      <FlatList
        data={items}
        keyExtractor={(item) => item.key}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 12 }}
        style={readable}
        ListHeaderComponent={
          <View className="gap-stack pb-stack pt-stack">
            <Text accessibilityRole="header" className="font-jk-extrabold text-[28px] leading-[34px]">
              {`Checking ${photosWord(items.length)}`}
            </Text>
            <Text className="text-[15px] text-muted-foreground">{`${done} of ${items.length} done`}</Text>
            <View
              className="h-[6px] overflow-hidden rounded-full bg-secondary"
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: items.length, now: done }}
            >
              <View className="h-[6px] rounded-full bg-brand" style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }} />
            </View>
          </View>
        }
        renderItem={({ item }) => <Row item={item} />}
        ListFooterComponent={
          Camera ? (
            <Pressable
              onPress={() => router.push({ pathname: "/add-tool/camera", params: { batch } })}
              accessibilityRole="button"
              className="min-h-[44px] justify-center active:opacity-60"
            >
              <Text className="font-jk-semibold text-[15px] text-brand-deep">Missed one? Take another photo</Text>
            </Pressable>
          ) : undefined
        }
        ListEmptyComponent={<Text className="text-[15px] text-muted-foreground">There are no photos in this batch.</Text>}
      />
      <View className="border-t border-border bg-background px-margin pt-item" style={{ paddingBottom: insets.bottom + 12 }}>
        <Button
          disabled={ready === 0}
          className={ready === 0 ? "opacity-50" : undefined}
          accessibilityState={{ disabled: ready === 0 }}
          onPress={() => router.replace({ pathname: "/add-tool/review", params: { batch } })}
        >
          {ready === 0 ? "Checking your photos…" : `Start reviewing · ${ready} ready`}
        </Button>
      </View>
    </View>
  );
}
