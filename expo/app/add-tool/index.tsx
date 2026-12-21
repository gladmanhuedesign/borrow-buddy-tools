import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { continueAfterPhotos, pickPhotos } from "@/lib/add-tool";
import { addManual, addPhotos, newBatchId } from "@/lib/drafts";
import { Camera, ImagePicker, NOT_IN_THIS_BUILD } from "@/lib/native-photo";
import { MAX_PHOTOS_PER_PICK } from "@/lib/photo-size";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type ChoiceProps = {
  symbol: Parameters<typeof symbolProps>[0];
  title: string;
  text: string;
  onPress: () => void;
  /** Why the choice cannot be used, when it cannot. */
  unavailable?: string | null;
};

function Choice({ symbol, title, text, onPress, unavailable }: ChoiceProps) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!!unavailable}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={unavailable ?? text}
      accessibilityState={{ disabled: !!unavailable }}
      className={cn("min-h-[64px] flex-row items-center gap-item rounded-card bg-card p-inset active:opacity-70", unavailable && "opacity-50")}
    >
      <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-brand-soft">
        <SymbolView {...symbolProps(symbol)} size={22} tintColor={colors.brandDeep} />
      </View>
      <View className="flex-1">
        <Text className="font-jk-bold text-[17px]">{title}</Text>
        <Text className="text-[15px] leading-[20px] text-muted-foreground">{unavailable ?? text}</Text>
      </View>
      <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />
    </Pressable>
  );
}

/** The "Add tools" sheet: three ways to start, each with its own control. */
export default function AddToolsSheet() {
  const insets = useSafeAreaInsets();
  const [picking, setPicking] = useState(false);

  const choose = async () => {
    if (picking) return;
    setPicking(true);
    try {
      const shots = await pickPhotos();
      if (shots.length === 0) return;
      const batchId = newBatchId();
      addPhotos(batchId, shots);
      continueAfterPhotos(batchId, shots.length);
    } finally {
      setPicking(false);
    }
  };

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 20, gap: 12 }}
    >
      <Choice
        symbol="camera"
        title="Take photos"
        text="One tool per photo. The camera stays open."
        unavailable={Camera ? null : NOT_IN_THIS_BUILD}
        onPress={() => router.replace({ pathname: "/add-tool/camera", params: { batch: newBatchId() } })}
      />
      <Choice
        symbol="photo.on.rectangle"
        title="Choose from photos"
        text={`Pick up to ${MAX_PHOTOS_PER_PICK} at once.`}
        unavailable={ImagePicker ? null : NOT_IN_THIS_BUILD}
        onPress={choose}
      />
      <Choice
        symbol="square.and.pencil"
        title="Add without a photo"
        text="Type the details yourself."
        onPress={() => {
          const batchId = newBatchId();
          addManual(batchId);
          router.replace({ pathname: "/add-tool/review", params: { batch: batchId } });
        }}
      />
    </ScrollView>
  );
}
