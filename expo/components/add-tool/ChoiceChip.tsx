import { Pressable } from "react-native";

import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";

type ChoiceChipProps = { label: string; selected: boolean; onPress: () => void; className?: string };

/** One choice in a row of chips, such as a condition or a power source. */
export function ChoiceChip({ label, selected, onPress, className }: ChoiceChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      aria-checked={selected}
      accessibilityLabel={label}
      className={cn(
        "min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-inset active:opacity-70",
        selected ? "bg-primary" : "bg-secondary",
        className,
      )}
    >
      <Text className={cn("font-jk-semibold text-[15px]", selected ? "text-primary-foreground" : "text-secondary-foreground")}>
        {label}
      </Text>
    </Pressable>
  );
}
