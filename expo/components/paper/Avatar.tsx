import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";

// Each pair keeps its initials at 4.5:1 or better.
const tints = [
  "bg-brand text-brand-foreground",
  "bg-primary text-primary-foreground",
  "bg-warning-soft text-warning",
  "bg-danger-soft text-danger",
] as const;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : (parts[0]?.[1] ?? "");
  return (first + last).toUpperCase();
}

function hash(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return h;
}

/** Two-letter initials on a colour picked from the name, as on the web app. */
export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const tint = tints[hash(name) % tints.length] ?? tints[0];
  const [box, text] = tint.split(" ");
  return (
    <View
      accessible={false}
      className={cn("items-center justify-center rounded-full", box)}
      style={{ width: size, height: size }}
    >
      <Text className={cn("font-jk-bold", text)} style={{ fontSize: Math.max(11, Math.round(size * 0.36)) }}>
        {initials(name)}
      </Text>
    </View>
  );
}
