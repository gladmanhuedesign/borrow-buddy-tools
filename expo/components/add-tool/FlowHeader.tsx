import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type FlowHeaderProps = {
  title: string;
  onBack: () => void;
  backLabel?: string;
  /** A text action on the right, such as Skip. */
  right?: ReactNode;
};

/** The top bar of the add-tool screens: back on the left, the step in the middle. */
export function FlowHeader({ title, onBack, backLabel = "Back", right }: FlowHeaderProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  return (
    <View className="bg-background px-stack" style={{ paddingTop: insets.top }}>
      <View className="min-h-[48px] flex-row items-center">
        <View className="w-[88px] items-start">
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
          >
            <SymbolView {...symbolProps("chevron.left")} size={22} tintColor={colors.foreground} />
          </Pressable>
        </View>
        <Text accessibilityRole="header" className="flex-1 text-center font-jk-bold text-[17px]">
          {title}
        </Text>
        <View className="w-[88px] items-end">{right}</View>
      </View>
    </View>
  );
}

/** A text button for the header's right side. */
export function HeaderTextButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="min-h-[44px] min-w-[44px] items-center justify-center px-stack active:opacity-60"
    >
      <Text className="font-jk-semibold text-[17px] text-brand-deep">{label}</Text>
    </Pressable>
  );
}
