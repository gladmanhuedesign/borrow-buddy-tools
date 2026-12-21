import { router } from "expo-router";
import { FlatList, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Avatar } from "@/components/paper/Avatar";
import { Chip } from "@/components/paper/Chip";
import { ListState } from "@/components/paper/ListState";
import { PaperBand } from "@/components/paper/PaperBand";
import { PhotoTile } from "@/components/paper/PhotoTile";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { shortDay, todayKicker } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { pickToolPhoto } from "@/lib/photos";
import { isActive, nextAction, sortByUrgency, type ToolRequest } from "@/lib/request-rules";
import { useRequests } from "@/lib/requests";
import { actionLabel, useRequestActions } from "@/lib/use-request-actions";
import { cn } from "@/lib/utils";

const firstName = (name: string) => name.split(" ")[0] ?? name;
const waiting = (request: ToolRequest) => request.status === "pending";

function kindLabel(request: ToolRequest): string {
  if (waiting(request)) return request.sentByMe ? "Your request" : "Request for you";
  return request.sentByMe ? "Borrowing" : "Lending";
}

// The same sentences as the website's "who has what" tile.
function headline(request: ToolRequest): string {
  const who = firstName(request.personName);
  const tool = request.tool.name;
  if (waiting(request)) return request.sentByMe ? `You asked to borrow ${who}'s ${tool}` : `${who} wants to borrow your ${tool}`;
  if (request.sentByMe) return request.status === "approved" ? `You're picking up ${who}'s ${tool}` : `You have ${who}'s ${tool}`;
  return request.status === "approved" ? `${who} is picking up your ${tool}` : `${who} has your ${tool}`;
}

function RequestTile({ request, large }: { request: ToolRequest; large: boolean }) {
  const act = useRequestActions();
  const action = nextAction(request);
  const notYetOut = waiting(request) || request.status === "approved";

  const status = request.overdue ? (
    <Chip label="Overdue" tone="danger" />
  ) : request.status === "return_pending" ? (
    <Chip label="Return pending" tone="warning" />
  ) : request.status === "pending" ? (
    <Chip label="Pending" tone="warning" />
  ) : request.status === "approved" ? (
    <Chip label="Approved" tone="brand" />
  ) : null;

  return (
    <PhotoTile
      title={large ? headline(request) : request.tool.name}
      photo={pickToolPhoto(request.tool)}
      size={large ? "large" : "normal"}
      onPress={() => router.push({ pathname: "/request/[id]", params: { id: request.id } })}
      accessibilityLabel={`${headline(request)}. Open the request for ${request.tool.name}`}
      topLeft={<Chip label={kindLabel(request)} />}
      topRight={status}
      leading={<Avatar name={request.personName} />}
      actions={
        request.canAnswer ? (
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
        ) : undefined
      }
    >
      {large ? null : (
        <Text className="text-[15px] leading-[20px] text-muted-foreground">
          {request.sentByMe ? `from ${request.personName}` : waiting(request) ? `for ${request.personName}` : `to ${request.personName}`}
        </Text>
      )}
      <Text className={cn("text-[15px] leading-[20px]", request.overdue ? "font-jk-bold text-danger" : "text-muted-foreground")}>
        {notYetOut ? `${shortDay(request.startDate)} to ${shortDay(request.endDate)}` : `Due ${shortDay(request.endDate)}`}
      </Text>
    </PhotoTile>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { requests, loading, problem, reload } = useRequests();
  const active = sortByUrgency((requests ?? []).filter(isActive));

  return (
    <FlatList
      className="flex-1 bg-background"
      data={active}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? clearance : insets.bottom + 20 }}
      ListHeaderComponent={<PaperBand kicker={todayKicker()} title="Who has what" />}
      ListEmptyComponent={
        <ListState
          loading={loading}
          problem={problem}
          onRetry={reload}
          what="Your loans"
          emptyTitle="Everything is back home"
          emptyText="Tools you lend or borrow, and requests waiting for an answer, show here."
        />
      }
      renderItem={({ item, index }) => (
        <View className="px-margin pb-margin" style={readable}>
          <RequestTile request={item} large={index === 0} />
        </View>
      )}
    />
  );
}
