import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { depth } from "@/lib/theme";
import { cn } from "@/lib/utils";

const tones = {
  plain: { box: "bg-card", text: "text-card-foreground" },
  danger: { box: "bg-danger-soft", text: "text-danger" },
  warning: { box: "bg-warning-soft", text: "text-warning" },
  brand: { box: "bg-brand", text: "text-brand-foreground" },
};

/** A small status pill, as on the web app's photo tiles. */
export function Chip({ label, tone = "plain" }: { label: string; tone?: keyof typeof tones }) {
  return (
    <View className={cn("rounded-full px-item py-[5px]", tones[tone].box)} style={depth.card}>
      <Text className={cn("font-jk-semibold text-[13px] leading-[18px]", tones[tone].text)}>{label}</Text>
    </View>
  );
}
