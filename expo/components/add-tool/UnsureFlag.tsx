import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** The amber note on a tool the AI was not sure about. */
export function UnsureFlag({ title, text, action }: { title: string; text: string; action?: { label: string; onPress: () => void } }) {
  const colors = useThemeColors();
  return (
    <View testID="unsure-flag" className="flex-row gap-item rounded-card border border-amber bg-amber-soft p-inset">
      <SymbolView {...symbolProps("exclamationmark.triangle")} size={20} tintColor={colors.amber} />
      <View className="flex-1 gap-inline">
        <Text className="font-jk-bold text-[15px] text-warning">{title}</Text>
        <Text className="text-[15px] leading-[21px] text-warning">{text}</Text>
        {action ? (
          <Pressable
            onPress={action.onPress}
            accessibilityRole="button"
            className="min-h-[44px] justify-center self-start active:opacity-60"
          >
            <Text className="font-jk-bold text-[15px] text-warning underline">{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** Two or three names to tap instead of typing one. */
export function NameSuggestions({ names, onPick }: { names: string[]; onPick: (index: number) => void }) {
  if (names.length === 0) return null;
  return (
    <View className="flex-row flex-wrap gap-stack" accessibilityLabel="Suggested names">
      {names.map((name, index) => (
        <Pressable
          key={name}
          onPress={() => onPick(index)}
          accessibilityRole="button"
          accessibilityLabel={`Use the name ${name}`}
          className="min-h-[44px] items-center justify-center rounded-full border border-amber bg-amber-soft px-inset active:opacity-70"
        >
          <Text className="font-jk-semibold text-[15px] text-warning">{name}</Text>
        </Pressable>
      ))}
    </View>
  );
}
