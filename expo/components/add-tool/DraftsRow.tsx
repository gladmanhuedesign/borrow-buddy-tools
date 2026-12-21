import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useRef } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { deleteDraft, type Draft, DRAFTS_KEY, loadDrafts } from "@/lib/drafts";
import { symbolProps } from "@/lib/symbols";
import { depth, useThemeColors } from "@/lib/theme";
import { useApi, writeCached } from "@/lib/use-api";

// As long as the Undo toast stays up; the draft is deleted when that time is over.
const UNDO_WINDOW = 6500;

const note = (draft: Draft) =>
  draft.status === "checking"
    ? "Being checked"
    : draft.status === "failed"
      ? "Photo couldn't be read"
      : draft.status === "unsure"
        ? "Needs a name"
        : "Waiting for your review";

/** "Drafts · N" at the top of My Tools: photographed tools nobody else can see until they are reviewed. */
export function DraftsRow() {
  const colors = useThemeColors();
  const toast = useToast();
  const { data, reload } = useApi(DRAFTS_KEY, loadDrafts);
  const removing = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const drafts = data ?? [];
  if (drafts.length === 0) return null;

  const remove = (draft: Draft) => {
    writeCached<Draft[]>(DRAFTS_KEY, (list) => list?.filter((other) => other.id !== draft.id));
    const timer = setTimeout(() => {
      removing.current.delete(draft.id);
      deleteDraft(draft.id).catch(() => {
        toast.show({ message: "That draft couldn't be deleted. Try again." });
        void reload();
      });
    }, UNDO_WINDOW);
    removing.current.set(draft.id, timer);
    toast.show({
      message: "Draft deleted",
      action: {
        label: "Undo",
        onPress: () => {
          const waiting = removing.current.get(draft.id);
          if (!waiting) return;
          clearTimeout(waiting);
          removing.current.delete(draft.id);
          void reload();
        },
      },
    });
  };

  return (
    <View testID="drafts-row" className="gap-stack rounded-card bg-card p-inset" style={depth.card}>
      <Text accessibilityRole="header" className="font-jk-bold text-[17px]">{`Drafts · ${drafts.length}`}</Text>
      <Text className="text-[13px] text-muted-foreground">Only you can see these until you review them.</Text>
      {drafts.map((draft) => (
        <View key={draft.id} className="flex-row items-center gap-item">
          <View className="h-[52px] w-[52px] items-center justify-center overflow-hidden rounded-control bg-secondary">
            {draft.photoUrl ? (
              <Image source={{ uri: draft.photoUrl }} contentFit="cover" style={{ width: 52, height: 52 }} accessible={false} />
            ) : (
              <SymbolView {...symbolProps("camera")} size={20} tintColor={colors.mutedForeground} />
            )}
          </View>
          <View className="flex-1">
            <Text className="font-jk-semibold text-[15px]" numberOfLines={1}>
              {draft.name?.trim() || "Unnamed tool"}
            </Text>
            <Text className="text-[13px] text-muted-foreground">{note(draft)}</Text>
          </View>
          <Pressable
            onPress={() => router.push({ pathname: "/add-tool/review", params: { draft: draft.id } })}
            accessibilityRole="button"
            accessibilityLabel={`Review ${draft.name?.trim() || "unnamed tool"}`}
            className="min-h-[44px] items-center justify-center rounded-full bg-secondary px-inset active:bg-border"
          >
            <Text className="font-jk-bold text-[15px]">Review</Text>
          </Pressable>
          <Pressable
            onPress={() => remove(draft)}
            accessibilityRole="button"
            accessibilityLabel={`Delete draft ${draft.name?.trim() || "unnamed tool"}`}
            className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
          >
            <SymbolView {...symbolProps("trash")} size={18} tintColor={colors.mutedForeground} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}
