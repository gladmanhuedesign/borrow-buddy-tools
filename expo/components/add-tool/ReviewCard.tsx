import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CalmIn } from "@/components/motion/CalmIn";
import { ScanOverlay } from "@/components/motion/ScanOverlay";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import type { getToolOptions } from "@/lib/api.gen";
import {
  checkAgain,
  DRAFT_FIELDS,
  type DraftField,
  type DraftFields,
  type DraftItem,
  fieldsOf,
  isChecking,
  publish,
  skip,
} from "@/lib/drafts";
import { success, tick } from "@/lib/haptics";
import { FIELD_MS, fieldDelay, LABEL_CHIP_MS, labelChipDelay, MAX_LABEL_CHIPS, MOMENT_MS } from "@/lib/motion-timings";
import { readable } from "@/lib/layout";
import { firstReveal } from "@/lib/revealed";
import { Camera } from "@/lib/native-photo";
import { symbolProps } from "@/lib/symbols";
import { useToastClearance } from "@/lib/toast-clearance";
import { depth, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { ChoiceChip } from "./ChoiceChip";
import { FlowHeader, HeaderTextButton } from "./FlowHeader";
import { TypePicker } from "./TypePicker";
import { NameSuggestions, UnsureFlag } from "./UnsureFlag";
import { VisibilityPicker } from "./VisibilityPicker";

export type ToolOptions = Awaited<ReturnType<typeof getToolOptions>>;

/** What the AI recognised, as up to three short labels for the photo. */
function labelsOf(draft: NonNullable<DraftItem["draft"]>, options: ToolOptions | undefined): string[] {
  const filled = (field: DraftField) => draft.aiFilled.includes(field);
  return [
    filled("toolType") ? options?.toolTypes.find((type) => type.value === draft.toolType)?.label : null,
    filled("brand") ? draft.brand : null,
    filled("powerSource") ? options?.powerSources.find((power) => power.value === draft.powerSource)?.label : null,
  ]
    .filter((label): label is string => !!label)
    .slice(0, MAX_LABEL_CHIPS);
}

type ReviewCardProps = {
  item: DraftItem;
  /** 1-based place of this tool in its batch. */
  position: number;
  total: number;
  isLast: boolean;
  options: ToolOptions | undefined;
  onBack: () => void;
  /** Called once the tool is saved or skipped. */
  onDone: () => void;
};

const sections: { field: DraftField; label: string; placeholder: string }[] = [
  { field: "shortDescription", label: "Short description", placeholder: "One line about this tool" },
  { field: "commonUses", label: "Common uses", placeholder: "One per line, e.g.\n- Drilling into brick" },
  { field: "howToUse", label: "How to use", placeholder: "One per line, e.g.\n- Mark the spot first" },
  { field: "commonProjects", label: "Common projects", placeholder: "One per line, e.g.\n- Hanging shelves" },
  { field: "safetyTips", label: "Safety tips", placeholder: "One per line, e.g.\n- Wear safety glasses" },
];

/** The order the filled fields come in, top to bottom. */
const REVEAL_ORDER: DraftField[] = ["name", "brand", "toolType", "categoryId", "condition", "powerSource", ...sections.map((s) => s.field)];

/** `at` is the field's turn in the reveal, or null when nothing plays. */
function Sparkle({ at = null }: { at?: number | null }) {
  const colors = useThemeColors();
  return (
    <CalmIn key={at === null ? "rest" : "pop"} kind="pop" play={at !== null} delay={at === null ? 0 : fieldDelay(at)} length={FIELD_MS}>
      <View accessibilityLabel="Filled in by AI" testID="ai-mark">
        <SymbolView {...symbolProps("sparkles")} size={14} tintColor={colors.brand} />
      </View>
    </CalmIn>
  );
}

function Label({ text, ai, at = null }: { text: string; ai: boolean; at?: number | null }) {
  return (
    <View className="flex-row items-center gap-inline">
      <Text className="font-jk-semibold text-[15px] text-muted-foreground">{text}</Text>
      {ai ? <Sparkle at={at} /> : null}
    </View>
  );
}

/** A filled field comes in on its turn with a brief green ring. The field itself is usable throughout. */
function Fill({ at, children }: { at: number | null; children: React.ReactNode }) {
  if (at === null) return <View>{children}</View>;
  return (
    <CalmIn kind="rise" delay={fieldDelay(at)} length={FIELD_MS} testID="field-fill">
      {children}
      <View pointerEvents="none" style={{ position: "absolute", top: -3, left: -3, right: -3, bottom: -3 }}>
        <RingOut delay={fieldDelay(at)} />
      </View>
    </CalmIn>
  );
}

function RingOut({ delay }: { delay: number }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setGone(true), delay + FIELD_MS * 2);
    return () => clearTimeout(timer);
  }, [delay]);
  if (gone) return null;
  return <CalmIn kind="fade" delay={delay} length={FIELD_MS} testID="field-ring" className="flex-1 rounded-control border-2 border-brand" />;
}

/** One tool at a time: the photo, what the AI filled in, and everything the owner can change. */
export function ReviewCard({ item, position, total, isLast, options, onBack, onDone }: ReviewCardProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  // Toasts sit above the Save button pinned to the bottom.
  useToastClearance(68);
  const [values, setValues] = useState<DraftFields>(() => fieldsOf(item.draft));
  const [hidden, setHidden] = useState<string[]>(() => item.draft?.hiddenGroupIds ?? []);
  const [open, setOpen] = useState<DraftField[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "skip" | null>(null);
  // What the owner typed or chose. The AI's answer is laid around these, never over them.
  const touched = useRef(new Set<DraftField>());
  const [aiFilled, setAiFilled] = useState<string[]>(() => item.draft?.aiFilled ?? []);

  const pending = isChecking(item);
  const draft = item.draft;

  // The answer arrives (or a retake clears it): fill in only the fields the owner has not touched.
  useEffect(() => {
    if (!draft) return;
    setValues((current) => {
      const next = { ...current };
      for (const field of DRAFT_FIELDS) if (!touched.current.has(field)) next[field] = draft[field];
      return next;
    });
    setAiFilled(draft.aiFilled.filter((field) => !touched.current.has(field as DraftField)));
  }, [draft]);

  const set = (field: DraftField, value: string | null) => {
    touched.current.add(field);
    setAiFilled((current) => current.filter((name) => name !== field));
    setValues((current) => ({ ...current, [field]: value }));
    setProblem(null);
  };
  const ai = (field: DraftField) => aiFilled.includes(field);

  // The first time this tool's answer is seen, its filled fields come in one after another.
  const [reveal, setReveal] = useState<DraftField[] | null>(null);
  const answered = !isChecking(item) && !!item.draft && item.draft.aiFilled.length > 0;
  useEffect(() => {
    const answer = item.draft;
    if (!answered || !answer) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    let alive = true;
    // Once per tool, also after the app restarts.
    void firstReveal(answer.id).then((first) => {
      if (!first || !alive) return;
      const filled = REVEAL_ORDER.filter((field) => answer.aiFilled.includes(field) && !touched.current.has(field));
      if (filled.length === 0) return;
      setReveal(filled);
      // One light tick per label chip, and one when the fields are in.
      timers = labelsOf(answer, options).map((_, index) => setTimeout(tick, labelChipDelay(index)));
      timers.push(setTimeout(tick, Math.min(MOMENT_MS.fieldsFill, fieldDelay(filled.length - 1) + FIELD_MS)));
    });
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
    // Only when the answer arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answered]);
  const at = (field: DraftField) => {
    const index = reveal?.indexOf(field) ?? -1;
    return index >= 0 && ai(field) ? index : null;
  };
  const labels = reveal && item.draft ? labelsOf(item.draft, options) : [];

  const save = async () => {
    if (busy) return;
    if ((values.name?.trim().length ?? 0) < 2) return setProblem("Give the tool a name of at least 2 characters.");
    if (!values.categoryId) return setProblem("Pick a category.");
    setBusy("save");
    const result = await publish(item.key, values, hidden);
    setBusy(null);
    if (!result.ok) return setProblem(result.message);
    success();
    toast.show({ message: `${result.name} added`, symbol: "checkmark.circle.fill" });
    onDone();
  };

  const skipIt = async () => {
    if (busy) return;
    setBusy("skip");
    await skip(item.key, values, hidden);
    setBusy(null);
    onDone();
  };

  const retakeIt = () => router.push({ pathname: "/add-tool/camera", params: { batch: item.batchId, retake: item.key } });
  const photo = item.localUri ?? draft?.photoUrl ?? null;
  const unsure = item.stage === "unsure";
  const failed = item.stage === "failed" || item.stage === "error";
  const sure = !pending && !unsure && !failed && draft?.confidence != null;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background">
        <FlowHeader
          title={total > 1 ? `Tool ${position} of ${total}` : "New tool"}
          onBack={onBack}
          right={item.manual && !draft ? undefined : <HeaderTextButton label="Skip" onPress={skipIt} disabled={busy !== null} />}
        />
        {total > 1 ? (
          <View className="flex-row gap-inline px-margin pb-stack" accessibilityLabel={`Tool ${position} of ${total}`}>
            {Array.from({ length: total }, (_, index) => (
              <View key={index} className={cn("h-[4px] flex-1 rounded-full", index < position ? "bg-brand" : "bg-secondary")} />
            ))}
          </View>
        ) : null}

        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 16 }}
          style={readable}
        >
          {photo ? (
            <View className="rounded-hero" style={depth.elevated}>
              <View className="aspect-[4/3] overflow-hidden rounded-hero bg-secondary">
                <Image source={{ uri: photo }} contentFit="cover" style={{ width: "100%", height: "100%" }} accessibilityLabel="Your photo of the tool" />
                {pending ? <ScanOverlay /> : null}
                {labels.length > 0 ? (
                  <View pointerEvents="none" className="absolute bottom-[12px] left-[12px] items-start gap-inline">
                    {labels.map((label, index) => (
                      <CalmIn
                        key={label}
                        kind="rise"
                        delay={labelChipDelay(index)}
                        length={LABEL_CHIP_MS}
                        testID="label-chip"
                        className="rounded-full bg-card px-item py-[4px]"
                      >
                        <Text className="font-jk-semibold text-[13px]">{label}</Text>
                      </CalmIn>
                    ))}
                  </View>
                ) : null}
                {sure ? (
                  <View className="absolute left-[12px] top-[12px] flex-row items-center gap-inline rounded-full bg-card px-item py-[6px]" style={depth.card}>
                    <Sparkle />
                    <Text className="font-jk-semibold text-[13px]">{`AI filled · ${draft?.confidence}% sure`}</Text>
                  </View>
                ) : null}
                {Camera ? (
                  <Pressable
                    onPress={retakeIt}
                    accessibilityRole="button"
                    accessibilityLabel="Retake photo"
                    className="absolute bottom-[12px] right-[12px] min-h-[44px] flex-row items-center gap-stack rounded-full bg-card px-inset active:opacity-70"
                    style={depth.card}
                  >
                    <SymbolView {...symbolProps("camera")} size={16} tintColor={colors.foreground} />
                    <Text className="font-jk-bold text-[15px]">Retake</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : Camera ? (
            <Pressable
              onPress={retakeIt}
              accessibilityRole="button"
              className="min-h-[56px] flex-row items-center justify-center gap-stack rounded-card bg-secondary active:opacity-70"
            >
              <SymbolView {...symbolProps("camera")} size={18} tintColor={colors.foreground} />
              <Text className="font-jk-bold text-[15px]">Add a photo</Text>
            </Pressable>
          ) : null}

          {pending ? (
            <View testID="identifying" className="flex-row items-center gap-item rounded-card bg-brand-soft p-inset">
              <SymbolView {...symbolProps("sparkles")} size={18} tintColor={colors.brandDeep} />
              <Text className="flex-1 text-[15px] leading-[21px] text-brand-deep">
                Identifying your tool… about 5 seconds. You can start typing; the AI won't overwrite what you enter.
              </Text>
            </View>
          ) : unsure ? (
            <UnsureFlag
              title="Not sure what this is"
              text={`The AI was only ${draft?.confidence ?? 0}% sure, so the name is left for you. Tap a suggestion or type it.`}
            />
          ) : failed ? (
            <UnsureFlag
              title="Couldn't read this photo"
              text="Fill in the details yourself, or try again."
              action={draft ? { label: "Try again", onPress: () => void checkAgain(item.key) } : undefined}
            />
          ) : null}

          <View className="gap-stack">
            <Label text="Name" ai={ai("name")} at={at("name")} />
            <Fill at={at("name")}>
            <Input
              value={values.name ?? ""}
              onChangeText={(text) => set("name", text)}
              placeholder={pending ? "Identifying…" : "e.g. Hammer drill"}
              accessibilityLabel="Name"
              maxLength={100}
            />
            </Fill>
            {unsure && !values.name ? (
              <NameSuggestions
                names={(draft?.suggestions ?? []).map((suggestion) => suggestion.name)}
                onPick={(index) => {
                  const suggestion = draft?.suggestions[index];
                  if (!suggestion) return;
                  set("name", suggestion.name);
                  if (suggestion.toolType && !touched.current.has("toolType")) set("toolType", suggestion.toolType);
                }}
              />
            ) : null}
          </View>

          <View className="gap-stack">
            <Label text="Brand" ai={ai("brand")} at={at("brand")} />
            <Fill at={at("brand")}>
            <Input
              value={values.brand ?? ""}
              onChangeText={(text) => set("brand", text)}
              placeholder={pending ? "Identifying…" : "e.g. Bosch"}
              accessibilityLabel="Brand"
              maxLength={60}
            />
            </Fill>
          </View>

          <View className="gap-stack">
            <Label text="Type" ai={ai("toolType")} at={at("toolType")} />
            <Fill at={at("toolType")}>
              <TypePicker value={values.toolType} options={options?.toolTypes ?? []} onChange={(value) => set("toolType", value)} />
            </Fill>
          </View>

          <View className="gap-stack">
            <Label text="Category" ai={ai("categoryId")} at={at("categoryId")} />
            <View className="flex-row flex-wrap gap-stack" accessibilityRole="radiogroup" accessibilityLabel="Category">
              {(options?.categories ?? []).map((category) => (
                <ChoiceChip
                  key={category.id}
                  label={category.name}
                  selected={values.categoryId === category.id}
                  onPress={() => set("categoryId", category.id)}
                />
              ))}
            </View>
          </View>

          <View className="gap-stack">
            <Label text="Condition" ai={ai("condition")} at={at("condition")} />
            <View className="flex-row flex-wrap gap-stack" accessibilityRole="radiogroup" accessibilityLabel="Condition">
              {(options?.conditions ?? []).map((condition) => (
                <ChoiceChip
                  key={condition.value}
                  label={condition.label}
                  selected={values.condition === condition.value}
                  onPress={() => set("condition", values.condition === condition.value ? null : condition.value)}
                />
              ))}
            </View>
          </View>

          <View className="gap-stack">
            <Label text="Power" ai={ai("powerSource")} at={at("powerSource")} />
            <View className="flex-row flex-wrap gap-stack" accessibilityRole="radiogroup" accessibilityLabel="Power">
              {(options?.powerSources ?? []).map((power) => (
                <ChoiceChip
                  key={power.value}
                  label={power.label}
                  selected={values.powerSource === power.value}
                  onPress={() => set("powerSource", values.powerSource === power.value ? null : power.value)}
                />
              ))}
            </View>
          </View>

          <View className="rounded-card bg-card" style={depth.card}>
            {sections.map((section, index) => {
              const expanded = open.includes(section.field);
              return (
                <View key={section.field} className={index > 0 ? "border-t border-border" : undefined}>
                  <Pressable
                    onPress={() =>
                      setOpen((current) =>
                        expanded ? current.filter((field) => field !== section.field) : [...current, section.field],
                      )
                    }
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    accessibilityLabel={section.label}
                    className="min-h-[52px] flex-row items-center gap-stack px-inset active:opacity-60"
                  >
                    <Text className="font-jk-semibold text-[17px]">{section.label}</Text>
                    {ai(section.field) ? <Sparkle at={at(section.field)} /> : null}
                    <View className="flex-1" />
                    {!expanded && values[section.field] ? (
                      <Text className="text-[13px] text-muted-foreground">Filled in</Text>
                    ) : null}
                    <SymbolView {...symbolProps(expanded ? "chevron.up" : "chevron.down")} size={16} tintColor={colors.mutedForeground} />
                  </Pressable>
                  {expanded ? (
                    <View className="px-inset pb-inset">
                      <Input
                        value={values[section.field] ?? ""}
                        onChangeText={(text) => set(section.field, text)}
                        placeholder={section.placeholder}
                        accessibilityLabel={section.label}
                        multiline={section.field !== "shortDescription"}
                        textAlignVertical="top"
                        className={section.field === "shortDescription" ? undefined : "min-h-[110px]"}
                      />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>

          <VisibilityPicker groups={options?.groups ?? []} hidden={hidden} onChange={setHidden} />
        </ScrollView>

        <View className="gap-stack border-t border-border bg-background px-margin pt-item" style={{ paddingBottom: insets.bottom + 12 }}>
          {problem ? (
            <Text accessibilityRole="alert" className="text-[15px] text-danger">
              {problem}
            </Text>
          ) : null}
          <Button onPress={save} disabled={busy !== null} className={busy ? "opacity-60" : undefined}>
            {busy === "save" ? "Saving…" : total <= 1 ? "Save tool" : isLast ? "Save & finish" : "Save & next"}
          </Button>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
