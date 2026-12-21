import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, type ScrollViewInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ApprovedMoment } from "@/components/motion/ApprovedMoment";
import { Chip } from "@/components/paper/Chip";
import { ListState } from "@/components/paper/ListState";
import { Messages } from "@/components/requests/Messages";
import { NotifyCard } from "@/components/requests/NotifyCard";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getRequest, markApprovalSeen, type GetRequestOutput } from "@/lib/api.gen";
import { shortDay } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { pickToolPhoto } from "@/lib/photos";
import { firstName } from "@/lib/request-dates";
import { nextAction } from "@/lib/request-rules";
import { addPickupToCalendar } from "@/lib/share-calendar";
import { useRequests } from "@/lib/requests";
import { symbolProps } from "@/lib/symbols";
import { depth, useThemeColors } from "@/lib/theme";
import { useApi, writeCached } from "@/lib/use-api";
import { actionLabel, useRequestActions } from "@/lib/use-request-actions";

export default function RequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const act = useRequestActions();
  const toast = useToast();
  const scroll = useRef<ScrollViewInstance>(null);
  const messagesTop = useRef(0);
  const key = `request:${id}`;
  const { data, loading, problem, reload } = useApi(key, () => getRequest({ id }));
  // A step taken here or on another screen shows at once: the shared list holds the newest state.
  const { requests } = useRequests();
  const request = requests?.find((r) => r.id === id) ?? data?.request;

  // Whether the approval was still unseen when this page first loaded: the moment plays only then.
  const firstSight = useRef<boolean | null>(null);
  if (data && firstSight.current === null) firstSight.current = data.approvalUnseen;

  // Seeing the approval once is enough: it is not announced again.
  const unseen = data?.approvalUnseen === true;
  useEffect(() => {
    if (!unseen) return;
    markApprovalSeen({ id })
      .then(() => writeCached<GetRequestOutput>(key, (page) => (page ? { ...page, approvalUnseen: false } : page)))
      .catch(() => {});
  }, [unseen, id, key]);

  const header = (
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
  );

  if (!request) {
    return (
      <View className="flex-1 bg-background pt-group">
        {header}
        <ListState
          loading={loading}
          problem={problem}
          onRetry={reload}
          what="This request"
          emptyTitle="This request isn't here any more"
          emptyText="Go back to your requests."
        />
      </View>
    );
  }

  const tool = request.tool;
  const photo = pickToolPhoto(tool);
  const action = nextAction(request);
  const other = firstName(request.personName);
  const approvedForMe = request.sentByMe && request.status === "approved";
  const tone =
    request.overdue || request.status === "denied" || request.status === "canceled"
      ? "danger"
      : request.status === "pending" || request.status === "return_pending"
        ? "warning"
        : request.status === "approved" || request.status === "picked_up"
          ? "brand"
          : "plain";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        ref={scroll}
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        {header}
        <View className="gap-group px-margin pt-stack" style={readable}>
          <Pressable
            onPress={() => router.push({ pathname: "/tool/[id]", params: { id: tool.id } })}
            accessibilityRole="button"
            accessibilityLabel={`Open ${tool.name}`}
            className="min-h-[44px] flex-row items-center gap-item rounded-card bg-card p-inset active:opacity-80"
            style={depth.card}
          >
            <View className="h-[72px] w-[72px] overflow-hidden rounded-control bg-secondary">
              {photo ? <Image source={photo} contentFit="cover" style={{ width: "100%", height: "100%" }} accessible={false} /> : null}
            </View>
            <View className="flex-1 gap-inline">
              <Text accessibilityRole="header" className="font-jk-extrabold text-[22px] leading-[27px]">
                {tool.name}
              </Text>
              <Text className="text-[15px] leading-[20px] text-muted-foreground">
                {request.sentByMe ? `Requested from ${request.personName}` : `Requested by ${request.personName}`}
              </Text>
            </View>
            <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />
          </Pressable>

          {approvedForMe && data ? (
            <ApprovedMoment
              ownerName={request.personName}
              toolName={tool.name}
              photo={photo}
              startDate={request.startDate}
              play={firstSight.current === true}
              onMessage={() => scroll.current?.scrollTo({ y: messagesTop.current, animated: true })}
              onCalendar={() =>
                void addPickupToCalendar({ requestId: request.id, toolName: tool.name, ownerName: other, date: request.startDate }).then(
                  (shared) => {
                    if (!shared) toast.show({ message: "The calendar needs a newer build of the app." });
                  },
                )
              }
            />
          ) : null}

          <View className="gap-item rounded-card bg-card p-inset" style={depth.card}>
            <View className="flex-row items-center justify-between gap-item">
              <Text className="text-[15px] text-muted-foreground">Status</Text>
              <Chip label={request.overdue ? "Overdue" : request.statusLabel} tone={tone} />
            </View>
            <View className="h-hairline bg-border" />
            <View className="flex-row items-center justify-between gap-item">
              <Text className="text-[15px] text-muted-foreground">Days</Text>
              <Text className="flex-1 text-right font-jk-semibold text-[17px]">
                {shortDay(request.startDate)} to {shortDay(request.endDate)}
              </Text>
            </View>
            {data?.note ? (
              <>
                <View className="h-hairline bg-border" />
                <View className="gap-inline">
                  <Text className="text-[15px] text-muted-foreground">Note</Text>
                  <Text className="text-[17px] leading-[23px]">{data.note}</Text>
                </View>
              </>
            ) : null}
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

          {request.sentByMe && request.status === "pending" ? <NotifyCard ownerName={request.personName} /> : null}

          <View
            onLayout={(event) => {
              messagesTop.current = event.nativeEvent.layout.y;
            }}
          >
            <Messages requestId={id} otherName={other} />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
