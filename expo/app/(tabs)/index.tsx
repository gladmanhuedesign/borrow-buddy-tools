import { router } from "expo-router";
import { FlatList, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Avatar } from "@/components/paper/Avatar";
import { Chip } from "@/components/paper/Chip";
import { PaperBand } from "@/components/paper/PaperBand";
import { PhotoTile } from "@/components/paper/PhotoTile";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { shortDate, todayKicker } from "@/lib/dates";
import { type Activity, toolById } from "@/lib/example-data";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { applyAction, isOverdue, nextAction, sortByUrgency, useActivities } from "@/lib/lending";
import { pickToolPhoto } from "@/lib/photos";
import { cn } from "@/lib/utils";

const kindLabel = { borrowing: "Borrowing", lending: "Lending", request: "Your request" } as const;
const firstName = (name: string) => name.split(" ")[0] ?? name;

function headline(activity: Activity, tool: string): string {
  const who = firstName(activity.person);
  const thing = tool.toLowerCase();
  if (activity.kind === "borrowing") return `You have ${who}'s ${thing}`;
  if (activity.kind === "lending") return `${who} has your ${thing}`;
  return `You asked ${who} for the ${thing}`;
}

function personLine(activity: Activity): string {
  if (activity.kind === "borrowing") return `from ${activity.person}`;
  if (activity.kind === "lending") return `to ${activity.person}`;
  return `from ${activity.person}`;
}

function ActivityTile({ activity, large }: { activity: Activity; large: boolean }) {
  const toast = useToast();
  const tool = toolById(activity.toolId);
  if (!tool) return null;
  const overdue = isOverdue(activity);
  const action = nextAction(activity);

  const act = () => {
    const undo = applyAction(activity);
    if (action === "confirm_return") success();
    else tick();
    toast.show({
      message: action === "confirm_return" ? `${tool.name} marked as returned` : `Return started for the ${tool.name.toLowerCase()}`,
      action: { label: "Undo", onPress: undo },
    });
  };

  const status = overdue ? (
    <Chip label="Overdue" tone="danger" />
  ) : activity.status === "return_pending" ? (
    <Chip label="Return pending" tone="warning" />
  ) : activity.status === "pending" ? (
    <Chip label="Requested" tone="warning" />
  ) : null;

  return (
    <PhotoTile
      title={large ? headline(activity, tool.name) : tool.name}
      photo={pickToolPhoto(tool)}
      size={large ? "large" : "normal"}
      onPress={() => router.push({ pathname: "/tool/[id]", params: { id: tool.id } })}
      accessibilityLabel={`${headline(activity, tool.name)}. Open ${tool.name}`}
      topLeft={<Chip label={kindLabel[activity.kind]} />}
      topRight={status}
      leading={<Avatar name={activity.person} />}
      actions={
        action ? (
          <Button variant={action === "confirm_return" ? "default" : "tinted"} onPress={act}>
            {action === "confirm_return" ? "Confirm Return" : "Initiate Return"}
          </Button>
        ) : undefined
      }
    >
      {large ? null : <Text className="text-[15px] leading-[20px] text-muted-foreground">{personLine(activity)}</Text>}
      <Text className={cn("text-[15px] leading-[20px]", overdue ? "font-jk-bold text-danger" : "text-muted-foreground")}>
        {activity.kind === "request" ? `From ${shortDate(activity.dueInDays)}` : `Due ${shortDate(activity.dueInDays)}`}
      </Text>
    </PhotoTile>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const activities = sortByUrgency(useActivities());

  return (
    <FlatList
      className="flex-1 bg-background"
      data={activities}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? clearance : insets.bottom + 20 }}
      ListHeaderComponent={
        <PaperBand kicker={todayKicker()} title="Who has what" subtitle="Example tools and neighbours" />
      }
      ListEmptyComponent={
        <View className="px-margin" style={readable}>
          <Text className="font-jk-bold text-[17px]">Everything is back home</Text>
          <Text className="mt-inline text-[15px] text-muted-foreground">Loans and requests show here.</Text>
          <Button variant="tinted" className="mt-inset self-start" onPress={() => router.push("/tools")}>
            See my tools
          </Button>
        </View>
      }
      renderItem={({ item, index }) => (
        <View className="px-margin pb-margin" style={readable}>
          <ActivityTile activity={item} large={index === 0} />
        </View>
      )}
    />
  );
}
