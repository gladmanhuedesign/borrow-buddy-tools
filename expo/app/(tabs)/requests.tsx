import { Image } from "expo-image";
import { useState } from "react";
import { FlatList, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { SegmentedControl } from "@/components/native";
import { Chip } from "@/components/paper/Chip";
import { PaperBand } from "@/components/paper/PaperBand";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { shortDate, todayKicker } from "@/lib/dates";
import { toolById, type ToolRequest } from "@/lib/example-data";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { pickToolPhoto } from "@/lib/photos";
import { answerRequest, canAnswer, useRequests } from "@/lib/requests";
import { depth } from "@/lib/theme";

const statusChip = {
  pending: { label: "Pending", tone: "warning" },
  approved: { label: "Approved", tone: "brand" },
  declined: { label: "Declined", tone: "danger" },
} as const;

function RequestCard({ request }: { request: ToolRequest }) {
  const toast = useToast();
  const tool = toolById(request.toolId);
  if (!tool) return null;
  const photo = pickToolPhoto(tool);
  const chip = statusChip[request.status];

  const answer = (status: "approved" | "declined") => {
    const undo = answerRequest(request.id, status);
    if (status === "approved") success();
    else tick();
    toast.show({
      message: status === "approved" ? `Approved for ${request.person}` : `Declined for ${request.person}`,
      action: { label: "Undo", onPress: undo },
    });
  };

  return (
    <View className="gap-item rounded-card bg-card p-inset" style={depth.card}>
      <View className="flex-row items-center gap-item">
        <View className="h-[64px] w-[64px] overflow-hidden rounded-control bg-secondary">
          {photo ? <Image source={photo} contentFit="cover" style={{ width: "100%", height: "100%" }} accessible={false} /> : null}
        </View>
        <View className="flex-1 gap-inline">
          <Text className="font-jk-bold text-[17px] leading-[22px]">{tool.name}</Text>
          <Text className="text-[15px] leading-[20px] text-muted-foreground">
            {request.direction === "sent" ? `Requested from ${request.person}` : `Requested by ${request.person}`}
          </Text>
          <Text className="text-[15px] leading-[20px] text-muted-foreground">
            {shortDate(request.fromInDays)} to {shortDate(request.toInDays)}
          </Text>
        </View>
      </View>
      {canAnswer(request) ? (
        <View className="flex-row gap-stack">
          <Button variant="tinted" className="flex-1" onPress={() => answer("declined")} accessibilityLabel={`Decline ${request.person}'s request`}>
            Decline
          </Button>
          <Button className="flex-1" onPress={() => answer("approved")} accessibilityLabel={`Approve ${request.person}'s request`}>
            Approve
          </Button>
        </View>
      ) : (
        <View className="flex-row">
          <Chip label={chip.label} tone={chip.tone} />
        </View>
      )}
    </View>
  );
}

export default function RequestsScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const all = useRequests();
  const [direction, setDirection] = useState<"sent" | "received">("received");
  const sent = all.filter((r) => r.direction === "sent");
  const received = all.filter((r) => r.direction === "received");

  return (
    <FlatList
      className="flex-1 bg-background"
      data={direction === "sent" ? sent : received}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? clearance : insets.bottom + 20 }}
      ListHeaderComponent={
        <View>
          <PaperBand kicker={todayKicker()} title="Tool Requests" subtitle="Example requests" />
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
      renderItem={({ item }) => (
        <View className="px-margin pb-item" style={readable}>
          <RequestCard request={item} />
        </View>
      )}
    />
  );
}
