import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Avatar } from "@/components/paper/Avatar";
import { ListState } from "@/components/paper/ListState";
import { PaperBand } from "@/components/paper/PaperBand";
import { Text } from "@/components/ui/Text";
import { listGroups } from "@/lib/api.gen";
import { todayKicker } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { depth, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

export default function GroupsScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const colors = useThemeColors();
  const { data, loading, problem, reload } = useApi("groups", async () => (await listGroups()).groups);
  return (
    <FlatList
      className="flex-1 bg-background"
      data={data ?? []}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? clearance : insets.bottom + 20 }}
      ListHeaderComponent={<PaperBand kicker={todayKicker()} title="Groups" />}
      ListEmptyComponent={
        <ListState
          loading={loading}
          problem={problem}
          onRetry={reload}
          what="Your groups"
          emptyTitle="No groups yet"
          emptyText="Groups you create or join on the website show here."
        />
      }
      renderItem={({ item }) => (
        <View className="px-margin pb-item" style={readable}>
          <View className="rounded-card" style={depth.card}>
            <Pressable
              onPress={() => router.push({ pathname: "/group/[id]", params: { id: item.id } })}
              accessibilityRole="button"
              accessibilityLabel={`Open ${item.name}`}
              className="gap-item rounded-card bg-card p-inset active:bg-secondary"
            >
              <View className="flex-row items-center gap-item">
                <View className="flex-1 gap-inline">
                  <Text className="font-jk-bold text-[17px] leading-[22px]">{item.name}</Text>
                  {item.description ? (
                    <Text className="text-[15px] leading-[20px] text-muted-foreground">{item.description}</Text>
                  ) : null}
                </View>
                <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={colors.mutedForeground} />
              </View>
              <View className="flex-row items-center gap-item">
                <View className="flex-row">
                  {item.memberNames.map((name, i) => (
                    <View key={`${name}-${i}`} className="rounded-full border-2 border-card" style={{ marginLeft: i === 0 ? 0 : -8 }}>
                      <Avatar name={name} size={28} />
                    </View>
                  ))}
                </View>
                <Text className="flex-1 text-[15px] text-muted-foreground">
                  {item.memberCount} {item.memberCount === 1 ? "member" : "members"} · {item.toolCount} {item.toolCount === 1 ? "tool" : "tools"}
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      )}
    />
  );
}
