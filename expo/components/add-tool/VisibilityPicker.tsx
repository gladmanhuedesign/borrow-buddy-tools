import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type Group = { id: string; name: string };
type VisibilityPickerProps = { groups: Group[]; hidden: string[]; onChange: (hidden: string[]) => void };

/** "Who can see it": every group by default, with a Change link to hide the tool from some. */
export function VisibilityPicker({ groups, hidden, onChange }: VisibilityPickerProps) {
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);
  const shown = groups.filter((group) => !hidden.includes(group.id)).length;
  const summary =
    groups.length === 0
      ? "Only you, until you join a group"
      : shown === groups.length
        ? `All ${groups.length} ${groups.length === 1 ? "group" : "groups"}`
        : `${shown} of ${groups.length} groups`;
  return (
    <View className="gap-stack rounded-card bg-card p-inset">
      <View className="flex-row items-center gap-item">
        <View className="flex-1">
          <Text className="text-[13px] text-muted-foreground">Who can see it</Text>
          <Text className="font-jk-semibold text-[17px]">{summary}</Text>
        </View>
        {groups.length > 0 ? (
          <Pressable
            onPress={() => setOpen((now) => !now)}
            accessibilityRole="button"
            accessibilityLabel={open ? "Done choosing groups" : "Change who can see it"}
            className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
          >
            <Text className="font-jk-bold text-[15px] text-brand-deep">{open ? "Done" : "Change"}</Text>
          </Pressable>
        ) : null}
      </View>
      {open
        ? groups.map((group) => {
            const visible = !hidden.includes(group.id);
            return (
              <Pressable
                key={group.id}
                onPress={() => onChange(visible ? [...hidden, group.id] : hidden.filter((id) => id !== group.id))}
                accessibilityRole="checkbox"
                aria-checked={visible}
                accessibilityLabel={group.name}
                className="min-h-[44px] flex-row items-center gap-item active:opacity-60"
              >
                <View
                  className="h-[24px] w-[24px] items-center justify-center rounded-[7px]"
                  style={{ backgroundColor: visible ? colors.brand : colors.secondary }}
                >
                  {visible ? <SymbolView {...symbolProps("checkmark")} size={14} tintColor={colors.brandForeground} /> : null}
                </View>
                <Text className="flex-1 text-base">{group.name}</Text>
              </Pressable>
            );
          })
        : null}
    </View>
  );
}
