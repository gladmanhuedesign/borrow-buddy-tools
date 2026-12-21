import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { SegmentedControl } from "@/components/native";
import { Chip } from "@/components/paper/Chip";
import { ListState } from "@/components/paper/ListState";
import { PaperBand } from "@/components/paper/PaperBand";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { shortDay, todayKicker } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { pickToolPhoto } from "@/lib/photos";
import { nextAction, type ToolRequest } from "@/lib/request-rules";
import { useRequests } from "@/lib/requests";
import { depth } from "@/lib/theme";
import { actionLabel, useRequestActions } from "@/lib/use-request-actions";

function statusTone(request: ToolRequest): "warning" | "brand" | "danger" | "plain" {
  if (request.overdue || request.status === "denied" || request.status === "canceled") return "danger";
  if (request.status === "pending" || request.status === "return_pending") return "warning";
  if (request.status === "approved" || request.status === "picked_up") return "brand";
  return "plain";
}

function RequestCard({ request }: { request: ToolRequest }) {
  const act = useRequestActions();
  const tool = request.tool;
  const photo = pickToolPhoto(tool);
  const action = nextAction(request);

  return (
    <View className="gap-item rounded-card bg-card p-inset" style={depth.card}>
      <Pressable
        onPress={() => router.push({ pathname: "/request/[id]", params: { id: request.id } })}
        accessibilityRole="button"
        accessibilityLabel={`Open the request for ${tool.name}`}
        className="min-h-[44px] flex-row items-center gap-item active:opacity-70"
      >
        <View className="h-[64px] w-[64px] overflow-hidden rounded-control bg-secondary">
          {photo ? <Image source={photo} contentFit="cover" style={{ width: "100%", height: "100%" }} accessible={false} /> : null}
        </View>
        <View className="flex-1 gap-inline">
          <Text className="font-jk-bold text-[17px] leading-[22px]">{tool.name}</Text>
          <Text className="text-[15px] leading-[20px] text-muted-foreground">
            {request.sentByMe ? `Requested from ${request.personName}` : `Requested by ${request.personName}`}
          </Text>
          <Text className="text-[15px] leading-[20px] text-muted-foreground">
            {shortDay(request.startDate)} to {shortDay(request.endDate)}
          </Text>
        </View>
      </Pressable>
      <View className="flex-row">
        <Chip label={request.overdue ? "Overdue" : request.statusLabel} tone={statusTone(request)} />
      </View>
      {request.canAnswer ? (
        <View className="flex-row gap-stack">
          <Button variant="tinted" className="flex-1" onPress={() => act(request, "deny")} accessibilityLabel={`Decline ${request.personName}'s request`}>
            Decline
          </Button>
          <Button className="flex-1" onPress={() => act(request, "approve")} accessibilityLabel={`Approve ${request.personName}'s request`}>
            Approve
          </Button>
        </View>
      ) : action ? (
        <Button variant={action === "start_return" ? "tinted" : "default"} onPress={() => act(request, action)}>
          {actionLabel[action]}
        </Button>
      ) : null}
    </View>
  );
}

export default function RequestsScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { requests, loading, problem, reload } = useRequests();
  const [direction, setDirection] = useState<"sent" | "received">("received");
  const sent = (requests ?? []).filter((r) => r.sentByMe);
  const received = (requests ?? []).filter((r) => !r.sentByMe);

  return (
    <FlatList
      className="flex-1 bg-background"
      data={direction === "sent" ? sent : received}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? clearance : insets.bottom + 20 }}
      ListHeaderComponent={
        <View>
          <PaperBand kicker={todayKicker()} title="Tool Requests" />
          <View className="px-margin pb-inset" style={readable}>
            <SegmentedControl
              value={direction}
              onChange={setDirection}
              options={[
                { value: "received", label: `Received (${received.length})` },
                { value: "sent", label: `Sent by Me (${sent.length})` },
              ]}
            />
          </View>
        </View>
      }
      ListEmptyComponent={
        <ListState
          loading={loading}
          problem={problem}
          onRetry={reload}
          what="Your requests"
          emptyTitle={direction === "sent" ? "You haven't asked for a tool yet" : "No one has asked for your tools yet"}
          emptyText={
            direction === "sent" ? "Tools you ask to borrow show here." : "Requests from people in your groups show here."
          }
        />
      }
      renderItem={({ item }) => (
        <View className="px-margin pb-item" style={readable}>
          <RequestCard request={item} />
        </View>
      )}
    />
  );
}
