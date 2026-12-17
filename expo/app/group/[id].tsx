import { router, Stack, useLocalSearchParams } from "expo-router";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/paper/Avatar";
import { PhotoTile } from "@/components/paper/PhotoTile";
import { Text } from "@/components/ui/Text";
import { groupById, toolById } from "@/lib/example-data";
import { readable } from "@/lib/layout";
import { pickToolPhoto } from "@/lib/photos";
import { useThemeColors } from "@/lib/theme";

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const group = groupById(id);
  const tools = (group?.toolIds ?? []).flatMap((toolId) => toolById(toolId) ?? []);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "",
          headerBackTitle: "Back",
          headerTintColor: colors.foreground,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          contentStyle: { backgroundColor: colors.background },
        }}
      />
      <FlatList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        data={tools}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        ListHeaderComponent={
          <View className="px-margin pb-inset pt-stack" style={readable}>
            <Text accessibilityRole="header" className="font-jk-extrabold text-[28px] leading-[34px]">
              {group?.name ?? "This group isn't here any more"}
            </Text>
            {group ? (
              <>
                <Text className="mt-inline text-[15px] text-muted-foreground">{group.description}</Text>
                <Text className="mt-group font-jk-bold text-[17px]">{group.members.length} members</Text>
                <View className="mt-item flex-row flex-wrap gap-item">
                  {group.members.map((name) => (
                    <View key={name} className="flex-row items-center gap-stack">
                      <Avatar name={name} size={28} />
                      <Text className="text-[15px]">{name}</Text>
                    </View>
                  ))}
                </View>
                <Text className="mt-group font-jk-bold text-[17px]">Tools in this group</Text>
              </>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View className="px-margin pb-margin" style={readable}>
            <PhotoTile
              title={item.name}
              photo={pickToolPhoto(item)}
              onPress={() => router.push({ pathname: "/tool/[id]", params: { id: item.id } })}
              accessibilityLabel={`Open ${item.name}`}
              leading={<Avatar name={item.mine ? "Sam Carter" : item.owner} />}
            >
              <Text className="text-[15px] leading-[20px] text-muted-foreground">
                {item.mine ? "Yours" : `by ${item.owner}`}
              </Text>
            </PhotoTile>
          </View>
        )}
      />
    </>
  );
}
