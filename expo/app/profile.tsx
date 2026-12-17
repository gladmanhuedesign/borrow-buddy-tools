import { Stack } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/paper/Avatar";
import { Text } from "@/components/ui/Text";
import { groups, me, tools } from "@/lib/example-data";
import { readable } from "@/lib/layout";
import { depth, useThemeColors } from "@/lib/theme";

function Row({ label, value, first = false }: { label: string; value: string; first?: boolean }) {
  return (
    <View>
      {first ? null : <View className="h-hairline bg-border" />}
      <View className="min-h-[52px] flex-row items-center justify-between gap-item py-item">
        <Text className="text-[15px] text-muted-foreground">{label}</Text>
        <Text className="flex-1 text-right font-jk-semibold text-[17px]">{value}</Text>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
    >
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
      <View className="px-margin pt-stack" style={readable}>
        <Text accessibilityRole="header" className="font-jk-extrabold text-[28px] leading-[34px]">
          Profile
        </Text>
        <View className="mt-group flex-row items-center gap-inset">
          <Avatar name={me.name} size={72} />
          <View className="flex-1">
            <Text className="font-jk-bold text-[22px] leading-[28px]">{me.name}</Text>
            <Text className="text-[15px] text-muted-foreground">Example account</Text>
          </View>
        </View>
        <View className="mt-group rounded-card bg-card px-inset" style={depth.card}>
          <Row first label="Display Name" value={me.name} />
          <Row label="Email" value={me.email} />
          <Row label="My tools" value={String(tools.filter((tool) => tool.mine).length)} />
          <Row label="Groups" value={String(groups.length)} />
        </View>
      </View>
    </ScrollView>
  );
}
