import { router } from "expo-router";
import { FlatList, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { DraftsRow } from "@/components/add-tool/DraftsRow";
import { Chip } from "@/components/paper/Chip";
import { ListState } from "@/components/paper/ListState";
import { PaperBand } from "@/components/paper/PaperBand";
import { PhotoTile } from "@/components/paper/PhotoTile";
import { Text } from "@/components/ui/Text";
import { listMyTools } from "@/lib/api.gen";
import { todayKicker } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { pickToolPhoto } from "@/lib/photos";
import { toolStatusChip } from "@/lib/tool-status";
import { tabAction } from "@/lib/tabs";
import { useApi } from "@/lib/use-api";
import { Button } from "@/components/ui/Button";
import { TabActionFab } from "@/components/tab-action";

export default function ToolsScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { data, loading, problem, reload } = useApi("tools", async () => (await listMyTools()).tools);

  return (
    <View className="flex-1 bg-background">
    <FlatList
      className="flex-1 bg-background"
      data={data ?? []}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? clearance : insets.bottom + 20 }}
      ListHeaderComponent={
        <View>
          <PaperBand kicker={todayKicker()} title="My Tools" />
          <View className="gap-inset px-margin pb-margin" style={readable}>
            <Button onPress={() => router.push("/add-tool")} accessibilityLabel="Snap a tool">
              Snap a tool
            </Button>
            <DraftsRow />
          </View>
        </View>
      }
      ListEmptyComponent={
        <ListState
          loading={loading}
          problem={problem}
          onRetry={reload}
          what="Your tools"
          emptyTitle="No tools yet"
          emptyText="Snap a tool to add your first one."
        />
      }
      renderItem={({ item }) => {
        const chip = toolStatusChip(item.status);
        return (
          <View className="px-margin pb-margin" style={readable}>
            <PhotoTile
              title={item.name}
              photo={pickToolPhoto(item)}
              onPress={() => router.push({ pathname: "/tool/[id]", params: { id: item.id } })}
              accessibilityLabel={`Open ${item.name}`}
              topRight={<Chip label={chip.label} tone={chip.tone} />}
            >
              {item.typeLabel && item.typeLabel !== item.name ? (
                <Text className="text-[15px] leading-[20px] text-muted-foreground">{item.typeLabel}</Text>
              ) : undefined}
            </PhotoTile>
          </View>
        );
      }}
    />
    <TabActionFab action={tabAction} />
    </View>
  );
}
