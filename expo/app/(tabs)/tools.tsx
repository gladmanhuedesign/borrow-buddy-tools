import { router } from "expo-router";
import { FlatList, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Chip } from "@/components/paper/Chip";
import { PaperBand } from "@/components/paper/PaperBand";
import { PhotoTile } from "@/components/paper/PhotoTile";
import { Text } from "@/components/ui/Text";
import { todayKicker } from "@/lib/dates";
import { tools } from "@/lib/example-data";
import { readable } from "@/lib/layout";
import { pickToolPhoto } from "@/lib/photos";

const mine = tools.filter((tool) => tool.mine);

export default function ToolsScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return (
    <FlatList
      className="flex-1 bg-background"
      data={mine}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? clearance : insets.bottom + 20 }}
      ListHeaderComponent={<PaperBand kicker={todayKicker()} title="My Tools" subtitle="Example tools" />}
      renderItem={({ item }) => (
        <View className="px-margin pb-margin" style={readable}>
          <PhotoTile
            title={item.name}
            photo={pickToolPhoto(item)}
            onPress={() => router.push({ pathname: "/tool/[id]", params: { id: item.id } })}
            accessibilityLabel={`Open ${item.name}`}
            topRight={item.status === "lent" ? <Chip label="Lent out" tone="warning" /> : <Chip label="Available" />}
          >
            {item.typeLabel && item.typeLabel !== item.name ? (
              <Text className="text-[15px] leading-[20px] text-muted-foreground">{item.typeLabel}</Text>
            ) : undefined}
          </PhotoTile>
        </View>
      )}
    />
  );
}
