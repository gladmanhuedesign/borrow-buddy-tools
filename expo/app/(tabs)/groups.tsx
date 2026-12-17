import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Avatar } from "@/components/paper/Avatar";
import { PaperBand } from "@/components/paper/PaperBand";
import { Text } from "@/components/ui/Text";
import { todayKicker } from "@/lib/dates";
import { groups } from "@/lib/example-data";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { depth, useThemeColors } from "@/lib/theme";

export default function GroupsScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const colors = useThemeColors();
  return (
    <FlatList
      className="flex-1 bg-background"
      data={groups}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? clearance : insets.bottom + 20 }}
      ListHeaderComponent={<PaperBand kicker={todayKicker()} title="Groups" subtitle="Example groups" />}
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
                  <Text className="text-[15px] leading-[20px] text-muted-foreground">{item.description}</Text>
                </View>
                <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={colors.mutedForeground} />
              </View>
              <View className="flex-row items-center gap-item">
                <View className="flex-row">
                  {item.members.slice(0, 4).map((name, i) => (
                    <View key={name} className="rounded-full border-2 border-card" style={{ marginLeft: i === 0 ? 0 : -8 }}>
                      <Avatar name={name} size={28} />
                    </View>
                  ))}
                </View>
                <Text className="flex-1 text-[15px] text-muted-foreground">
                  {item.members.length} members · {item.toolIds.length} tools
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      )}
    />
  );
}
