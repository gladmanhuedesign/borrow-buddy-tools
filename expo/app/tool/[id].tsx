import { Image } from "expo-image";
import { Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/paper/Avatar";
import { Chip } from "@/components/paper/Chip";
import { Text } from "@/components/ui/Text";
import { shortDate } from "@/lib/dates";
import { toolById } from "@/lib/example-data";
import { readable } from "@/lib/layout";
import { isOverdue, useActivities } from "@/lib/lending";
import { pickToolPhoto } from "@/lib/photos";
import { symbolProps } from "@/lib/symbols";
import { depth, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export default function ToolScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const activities = useActivities();
  const tool = toolById(id);

  const header = (
    <Stack.Screen
      options={{
        headerShown: true,
        title: "",
        headerBackTitle: "Back",
        headerTintColor: colors.foreground,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.foreground, fontFamily: "PlusJakartaSans_700Bold" },
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );

  if (!tool) {
    return (
      <View className="flex-1 bg-background px-margin pt-group">
        {header}
        <Text className="font-jk-bold text-[17px]">This tool isn't here any more</Text>
        <Text className="mt-inline text-[15px] text-muted-foreground">Go back to pick another one.</Text>
      </View>
    );
  }

  const photo = pickToolPhoto(tool);
  const loan = activities.find((a) => a.toolId === tool.id && a.kind !== "request");
  const overdue = loan ? isOverdue(loan) : false;
  const holder = loan ? (loan.kind === "lending" ? loan.person : "You") : null;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
    >
      {header}
      <View className="px-margin pt-stack" style={readable}>
        <View className="rounded-hero" style={depth.elevated}>
          <View className="aspect-[4/3] items-center justify-center overflow-hidden rounded-hero bg-secondary">
            {photo ? (
              <Image
                source={photo}
                contentFit="cover"
                transition={200}
                style={{ width: "100%", height: "100%" }}
                accessibilityLabel={tool.toolType && tool.typeLabel ? `A typical ${tool.typeLabel.toLowerCase()}` : tool.name}
              />
            ) : (
              <View className="items-center gap-stack">
                <SymbolView {...symbolProps("camera")} size={28} tintColor={colors.mutedForeground} />
                <Text className="font-jk-medium text-[15px] text-muted-foreground">No photo yet</Text>
              </View>
            )}
          </View>
        </View>

        <View className="mt-group flex-row flex-wrap items-center gap-stack">
          {overdue ? (
            <Chip label="Overdue" tone="danger" />
          ) : loan ? (
            <Chip label={loan.status === "return_pending" ? "Return pending" : "Lent out"} tone="warning" />
          ) : (
            <Chip label="Available" tone="brand" />
          )}
        </View>
        <Text accessibilityRole="header" className="mt-item font-jk-extrabold text-[28px] leading-[34px]">
          {tool.name}
        </Text>
        {tool.typeLabel && tool.typeLabel !== tool.name ? <Text className="mt-inline text-[15px] text-muted-foreground">{tool.typeLabel}</Text> : null}
        <Text className="mt-inset text-[17px] leading-[24px]">{tool.description}</Text>

        <View className="mt-group gap-item rounded-card bg-card p-inset" style={depth.card}>
          <View className="flex-row items-center gap-item">
            <Avatar name={tool.owner} />
            <View className="flex-1">
              <Text className="text-[13px] text-muted-foreground">Owner</Text>
              <Text className="font-jk-semibold text-[17px]">{tool.owner}</Text>
            </View>
          </View>
          {loan && holder ? (
            <>
              <View className="h-hairline bg-border" />
              <View className="flex-row items-center gap-item">
                <Avatar name={holder} />
                <View className="flex-1">
                  <Text className="text-[13px] text-muted-foreground">Has it now</Text>
                  <Text className="font-jk-semibold text-[17px]">{holder}</Text>
                </View>
                <Text className={cn("text-[15px]", overdue ? "font-jk-bold text-danger" : "text-muted-foreground")}>
                  Due {shortDate(loan.dueInDays)}
                </Text>
              </View>
            </>
          ) : null}
        </View>
      </View>
    </ScrollView>
  );
}
