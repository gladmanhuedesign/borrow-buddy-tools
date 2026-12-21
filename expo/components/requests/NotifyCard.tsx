import { useEffect, useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useNotificationPermission } from "@/lib/os/notifications";
import { dismissNotifyCard, notifyCardDismissed, turnOnNotifications } from "@/lib/push";
import { firstName } from "@/lib/request-dates";

/** Offered once a request is sent: only "Turn on notifications" shows Apple's own prompt. */
export function NotifyCard({ ownerName }: { ownerName: string }) {
  const { state } = useNotificationPermission();
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    notifyCardDismissed().then(setHidden, () => {});
  }, []);
  if (hidden || state !== "undetermined") return null;
  return (
    <View className="gap-item rounded-card bg-brand-soft p-inset">
      <View className="gap-inline">
        <Text className="font-jk-bold text-[17px] leading-[22px]">Want to know when {firstName(ownerName)} replies?</Text>
        <Text className="text-[15px] leading-[21px]">HasIt can notify you when a request is approved.</Text>
      </View>
      <View className="flex-row gap-stack">
        <Button
          variant="ghost"
          className="flex-1"
          onPress={() => {
            setHidden(true);
            void dismissNotifyCard();
          }}
        >
          Not now
        </Button>
        <Button
          className="flex-1"
          onPress={() => {
            setHidden(true);
            void turnOnNotifications();
          }}
        >
          Turn on notifications
        </Button>
      </View>
    </View>
  );
}
