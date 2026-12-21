import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";

import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type Option = { value: string; label: string };
type TypePickerProps = { value: string | null; options: Option[]; onChange: (value: string | null) => void };

/** Picks one of the standard tool types by typing a few letters of its name. */
export function TypePicker({ value, options, onChange }: TypePickerProps) {
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = options.find((option) => option.value === value);
  const matches = useMemo(() => {
    const text = query.trim().toLowerCase();
    return (text ? options.filter((option) => option.label.toLowerCase().includes(text)) : options).slice(0, 6);
  }, [options, query]);

  return (
    <View className="gap-stack">
      <Pressable
        onPress={() => setOpen((now) => !now)}
        accessibilityRole="button"
        accessibilityLabel={`Type: ${selected?.label ?? "not chosen"}`}
        accessibilityState={{ expanded: open }}
        className="min-h-[44px] flex-row items-center gap-stack rounded-control bg-input px-4 active:opacity-70"
      >
        <Text className={selected ? "flex-1 text-base" : "flex-1 text-base text-muted-foreground"}>
          {selected?.label ?? "Choose a type"}
        </Text>
        <SymbolView {...symbolProps(open ? "chevron.up" : "chevron.down")} size={16} tintColor={colors.mutedForeground} />
      </Pressable>
      {open ? (
        <View className="gap-stack rounded-control bg-secondary p-stack">
          <Input
            value={query}
            onChangeText={setQuery}
            placeholder="Search types, e.g. drill"
            accessibilityLabel="Search tool types"
            autoCorrect={false}
            className="bg-card"
          />
          {matches.map((option) => (
            <Pressable
              key={option.value}
              onPress={() => {
                onChange(option.value);
                setOpen(false);
                setQuery("");
              }}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              className="min-h-[44px] justify-center rounded-control px-item active:bg-border"
            >
              <Text className="text-base">{option.label}</Text>
            </Pressable>
          ))}
          {matches.length === 0 ? <Text className="px-item py-stack text-[15px] text-muted-foreground">No type matches.</Text> : null}
          {value ? (
            <Pressable
              onPress={() => {
                onChange(null);
                setOpen(false);
              }}
              accessibilityRole="button"
              className="min-h-[44px] justify-center px-item active:opacity-60"
            >
              <Text className="font-jk-semibold text-[15px] text-muted-foreground">No type</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
