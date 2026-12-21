import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DateField } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { ApiError, createRequest, type GetToolOutput, type ListRequestsOutput } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { datesProblem, dayKey, firstName } from "@/lib/request-dates";
import { useThemeColors } from "@/lib/theme";
import { readCached, writeCached } from "@/lib/use-api";

const inDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

/** Asks to borrow one tool: the days and an optional note. */
export default function NewRequestScreen() {
  const { toolId } = useLocalSearchParams<{ toolId: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const tool = readCached<GetToolOutput>(`tool:${toolId}`)?.tool;
  const [start, setStart] = useState(() => inDays(0));
  const [end, setEnd] = useState(() => inDays(1));
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const invalid = datesProblem(start, end);

  const send = async () => {
    if (invalid || sending) return;
    setSending(true);
    setProblem(null);
    try {
      const request = await createRequest({
        toolId,
        startDate: dayKey(start),
        endDate: dayKey(end),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      tick();
      // The tool page shows "Request sent" at once, and the request joins the list.
      writeCached<GetToolOutput>(`tool:${toolId}`, (current) => (current ? { ...current, openRequestId: request.id } : current));
      writeCached<ListRequestsOutput["requests"]>("requests", (list) => (list ? [request, ...list] : list));
      router.back();
    } catch (error) {
      setProblem(
        error instanceof ApiError && error.status < 500 && error.status !== 401
          ? error.message
          : "Your request didn't send. Check your connection and try again.",
      );
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={{ title: "Request to Borrow", headerTintColor: colors.foreground }} />
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View className="gap-group px-margin pt-group" style={readable}>
          {tool ? (
            <Text className="text-[17px] leading-[23px]">
              Ask {firstName(tool.ownerName)} to borrow the {tool.name}.
            </Text>
          ) : null}
          <View className="rounded-card bg-card px-inset py-stack">
            <DateField label="First day" value={start} onChange={setStart} />
            <View className="h-hairline bg-border" />
            <DateField label="Last day" value={end} onChange={setEnd} />
          </View>
          {invalid ? <Text className="text-[15px] text-danger">{invalid}</Text> : null}
          <View className="gap-stack">
            <Text className="font-jk-semibold text-[15px]">Note (optional)</Text>
            <Input
              value={note}
              onChangeText={setNote}
              placeholder="What do you need it for?"
              accessibilityLabel="Note"
              multiline
              maxLength={1000}
              className="min-h-[88px] bg-card"
              textAlignVertical="top"
            />
          </View>
          {problem ? <Text className="text-[15px] leading-[21px] text-danger">{problem}</Text> : null}
          <Button onPress={send} disabled={sending || invalid !== null} className={invalid ? "opacity-50" : undefined}>
            {sending ? "Sending" : "Send request"}
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
