import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/paper/Avatar";
import { Chip } from "@/components/paper/Chip";
import { ListState } from "@/components/paper/ListState";
import { NotifyCard } from "@/components/requests/NotifyCard";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { getTool } from "@/lib/api.gen";
import { shortDay } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { firstName } from "@/lib/request-dates";
import { pickToolPhoto } from "@/lib/photos";
import { symbolProps } from "@/lib/symbols";
import { depth, useThemeColors } from "@/lib/theme";
import { toolStatusChip } from "@/lib/tool-status";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

export default function ToolScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { data, loading, problem, reload } = useApi(`tool:${id}`, () => getTool({ id }));
  const tool = data?.tool;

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
      <View className="flex-1 bg-background pt-group">
        {header}
        <ListState
          loading={loading}
          problem={problem}
          onRetry={reload}
          what="This tool"
          emptyTitle="This tool isn't here any more"
          emptyText="Go back to pick another one."
        />
      </View>
    );
  }

  const photo = pickToolPhoto(tool);
  const loan = data?.loan ?? null;
  const overdue = loan?.overdue ?? false;
  const holder = loan ? (loan.heldByMe ? "You" : loan.personName) : null;
  const chip = toolStatusChip(tool.status);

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
            <Chip label={chip.label} tone={chip.label === "Available" ? "brand" : chip.tone} />
          )}
        </View>
        <Text accessibilityRole="header" className="mt-item font-jk-extrabold text-[28px] leading-[34px]">
          {tool.name}
        </Text>
        {tool.typeLabel && tool.typeLabel !== tool.name ? <Text className="mt-inline text-[15px] text-muted-foreground">{tool.typeLabel}</Text> : null}
        {tool.description ? <Text className="mt-inset text-[17px] leading-[24px]">{tool.description}</Text> : null}

        <View className="mt-group gap-item rounded-card bg-card p-inset" style={depth.card}>
          <View className="flex-row items-center gap-item">
            <Avatar name={tool.ownerName} />
            <View className="flex-1">
              <Text className="text-[13px] text-muted-foreground">Owner</Text>
              <Text className="font-jk-semibold text-[17px]">{tool.mine ? "You" : tool.ownerName}</Text>
            </View>
          </View>
          {loan && holder ? (
            <>
              <View className="h-hairline bg-border" />
              <View className="flex-row items-center gap-item">
                <Avatar name={loan.heldByMe ? "Me" : loan.personName} />
                <View className="flex-1">
                  <Text className="text-[13px] text-muted-foreground">Has it now</Text>
                  <Text className="font-jk-semibold text-[17px]">{holder}</Text>
                </View>
                <Text className={cn("text-[15px]", overdue ? "font-jk-bold text-danger" : "text-muted-foreground")}>
                  Due {shortDay(loan.endDate)}
                </Text>
              </View>
            </>
          ) : null}
        </View>

        {data?.openRequestId ? (
          <View className="mt-group gap-item">
            <Button
              variant="tinted"
              className="bg-brand-soft"
              onPress={() => router.push({ pathname: "/request/[id]", params: { id: data.openRequestId ?? "" } })}
              accessibilityLabel={`Request sent. ${firstName(tool.ownerName)} will reply. Open the request`}
            >
              {`Request sent · ${firstName(tool.ownerName)} will reply`}
            </Button>
            <NotifyCard ownerName={tool.ownerName} />
          </View>
        ) : data?.canRequest ? (
          <View className="mt-group gap-stack">
            <Button
              disabled={tool.status !== "available"}
              className={tool.status !== "available" ? "opacity-50" : undefined}
              onPress={() => router.push({ pathname: "/request/new", params: { toolId: tool.id } })}
            >
              Request to Borrow
            </Button>
            {tool.status !== "available" ? (
              <Text className="text-center text-[15px] text-muted-foreground">You can ask once it's available again.</Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}
