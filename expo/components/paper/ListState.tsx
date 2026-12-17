import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { depth } from "@/lib/theme";
import type { Problem } from "@/lib/use-api";

type ListStateProps = {
  loading: boolean;
  problem: Problem;
  onRetry: () => void;
  /** What could not be loaded, as in "Your tools could not be loaded." */
  what: string;
  emptyTitle: string;
  emptyText: string;
};

/** What a list shows instead of rows: its shape while loading, a retry after a failure, or a line when empty. */
export function ListState({ loading, problem, onRetry, what, emptyTitle, emptyText }: ListStateProps) {
  if (loading) {
    return (
      <View className="gap-item px-margin" style={readable} accessibilityLabel="Loading">
        {[0, 1, 2].map((row) => (
          <View key={row} className="gap-item rounded-card bg-card p-inset" style={depth.card}>
            <View className="h-[18px] w-3/5 rounded-full bg-muted" />
            <View className="h-[14px] w-4/5 rounded-full bg-muted" />
            <View className="h-[14px] w-2/5 rounded-full bg-muted" />
          </View>
        ))}
      </View>
    );
  }
  if (problem === "unavailable") {
    return (
      <View className="px-margin" style={readable}>
        <Text className="font-jk-bold text-[17px]">Not available in this preview</Text>
        <Text className="mt-inline text-[15px] leading-[21px] text-muted-foreground">
          This preview can't reach your data. Open the main preview to see it.
        </Text>
      </View>
    );
  }
  if (problem === "failed") {
    return (
      <View className="px-margin" style={readable}>
        <Text className="font-jk-bold text-[17px]">{what} could not be loaded</Text>
        <Text className="mt-inline text-[15px] leading-[21px] text-muted-foreground">Check your connection and try again.</Text>
        <Button variant="tinted" className="mt-inset self-start" onPress={onRetry}>
          Try again
        </Button>
      </View>
    );
  }
  return (
    <View className="px-margin" style={readable}>
      <Text className="font-jk-bold text-[17px]">{emptyTitle}</Text>
      <Text className="mt-inline text-[15px] leading-[21px] text-muted-foreground">{emptyText}</Text>
    </View>
  );
}
