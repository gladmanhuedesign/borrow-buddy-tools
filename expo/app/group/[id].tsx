import { router, Stack, useLocalSearchParams } from "expo-router";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/paper/Avatar";
import { ListState } from "@/components/paper/ListState";
import { PhotoTile } from "@/components/paper/PhotoTile";
import { Text } from "@/components/ui/Text";
import { getGroup } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { pickToolPhoto } from "@/lib/photos";
import { useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { data: group, loading, problem, reload } = useApi(`group:${id}`, () => getGroup({ id }));
  const tools = group?.tools ?? [];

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
          group ? (
            <View className="px-margin pb-inset pt-stack" style={readable}>
              <Text accessibilityRole="header" className="font-jk-extrabold text-[28px] leading-[34px]">
                {group.name}
              </Text>
              {group.description ? <Text className="mt-inline text-[15px] text-muted-foreground">{group.description}</Text> : null}
              <Text className="mt-group font-jk-bold text-[17px]">
                {group.members.length} {group.members.length === 1 ? "member" : "members"}
              </Text>
              <View className="mt-item flex-row flex-wrap gap-item">
                {group.members.map((member) => (
                  <View key={member.id} className="flex-row items-center gap-stack">
                    <Avatar name={member.name} size={28} />
                    <Text className="text-[15px]">{member.name}</Text>
                  </View>
                ))}
              </View>
              <Text className="mt-group font-jk-bold text-[17px]">Tools in this group</Text>
            </View>
          ) : (
            <View className="pt-group" />
          )
        }
        ListEmptyComponent={
          <ListState
            loading={loading}
            problem={problem}
            onRetry={reload}
            what="This group"
            emptyTitle="No tools shared here yet"
            emptyText="Tools that members share with this group show here."
          />
        }
        renderItem={({ item }) => (
          <View className="px-margin pb-margin" style={readable}>
            <PhotoTile
              title={item.name}
              photo={pickToolPhoto(item)}
              onPress={() => router.push({ pathname: "/tool/[id]", params: { id: item.id } })}
              accessibilityLabel={`Open ${item.name}`}
              leading={<Avatar name={item.ownerName} />}
            >
              <Text className="text-[15px] leading-[20px] text-muted-foreground">
                {item.mine ? "Yours" : `by ${item.ownerName}`}
              </Text>
            </PhotoTile>
          </View>
        )}
      />
    </>
  );
}
