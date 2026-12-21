import { useEffect, useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { listRequestMessages, sendRequestMessage, type ListRequestMessagesOutput } from "@/lib/api.gen";
import { useApi, writeCached } from "@/lib/use-api";
import { cn } from "@/lib/utils";

type Message = ListRequestMessagesOutput["messages"][number];
const REFRESH_MS = 10_000;

const time = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** The messages on one request, refreshed every 10 seconds while the page is open, with a box to write one. */
export function Messages({ requestId, otherName }: { requestId: string; otherName: string }) {
  const key = `messages:${requestId}`;
  const { data, loading, problem, reload } = useApi(key, async () => (await listRequestMessages({ id: requestId })).messages);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => void reload(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [reload]);

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setFailed(false);
    try {
      const sent = await sendRequestMessage({ id: requestId, text: body });
      writeCached<Message[]>(key, (list) => [...(list ?? []).filter((m) => m.id !== sent.id), sent]);
      setText("");
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <View className="gap-item">
      <Text accessibilityRole="header" className="font-jk-bold text-[20px] leading-[25px]">
        Messages
      </Text>
      {data === undefined ? (
        loading ? (
          <View className="gap-stack">
            <View className="h-[44px] w-3/5 rounded-control bg-muted" />
            <View className="h-[44px] w-2/5 self-end rounded-control bg-muted" />
          </View>
        ) : problem ? (
          <View className="gap-stack">
            <Text className="text-[15px] leading-[21px] text-muted-foreground">
              The messages could not be loaded. Check your connection and try again.
            </Text>
            <Button variant="tinted" className="self-start" onPress={reload}>
              Try again
            </Button>
          </View>
        ) : null
      ) : data.length === 0 ? (
        <Text className="text-[15px] leading-[21px] text-muted-foreground">
          No messages yet. Write to {otherName} to agree on pickup.
        </Text>
      ) : (
        <View className="gap-stack">
          {data.map((message) => (
            <View
              key={message.id}
              className={cn(
                "max-w-[85%] gap-inline rounded-card px-inset py-item",
                message.mine ? "self-end bg-brand-soft" : "self-start bg-card",
              )}
            >
              <Text className="text-[17px] leading-[23px]">{message.text}</Text>
              <Text className="text-[13px] text-muted-foreground">
                {message.mine ? "You" : message.senderName} · {time(message.createdAt)}
              </Text>
            </View>
          ))}
        </View>
      )}
      <View className="flex-row items-end gap-stack">
        <Input
          className="flex-1"
          value={text}
          onChangeText={setText}
          placeholder={`Message ${otherName}`}
          accessibilityLabel={`Message ${otherName}`}
          multiline
          maxLength={2000}
        />
        <Button onPress={send} disabled={sending || text.trim() === ""} className={cn(text.trim() === "" && "opacity-50")}>
          {sending ? "Sending" : "Send"}
        </Button>
      </View>
      {failed ? (
        <Text className="text-[15px] text-danger">That message didn't send. Check your connection and try again.</Text>
      ) : null}
    </View>
  );
}
