import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AlertCircle, Camera, Check, ChevronDown, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { PowerSourceIcon } from "@/components/tools/PowerSourceIcon";
import { ToolTypeSelect } from "@/components/tools/ToolTypeSelect";
import { toolConditionLabels, toolPowerSourceLabels } from "@/config/toolCategories";
import { checkAgain, fieldsOf, publish, saveFields, skip } from "@/hooks/useToolDrafts";
import { cn } from "@/lib/utils";
import { alternativesOf, isChecking, type DraftItem } from "@/types/toolDraft";
import { DRAFT_FIELDS, type AnalysisAlternative, type CategoryOption, type DraftField, type DraftFields } from "@/utils/draftRules";
import { fly, photoCopy } from "@/components/motion/fly";
import { ScanOverlay } from "@/components/motion/ScanOverlay";
import {
  EASE,
  FIELD_MS,
  LABEL_CHIP_MS,
  MAX_LABEL_CHIPS,
  MOMENT_MS,
  PARTS,
  calm,
  fieldDelay,
  labelChipDelay,
} from "@/utils/motionTimings";
import { useAddTools } from "./AddToolsSheet";
import { NameSuggestions, UnsureFlag } from "./UnsureFlag";
import { VisibilityPicker, type GroupOption } from "./VisibilityPicker";

interface ReviewCardProps {
  item: DraftItem;
  /** "Tool 2 of 5". */
  position: number;
  total: number;
  /** Nothing left to review after this one. */
  isLast: boolean;
  categories: CategoryOption[];
  groups: GroupOption[];
  onBack: () => void;
  /** Called after the tool was saved or skipped. */
  onDone: () => void;
}

const chip = (active: boolean) =>
  cn(
    "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
    active ? "bg-primary text-primary-foreground" : "bg-card text-foreground shadow-card hover:bg-secondary",
  );

/** Answers already revealed once, so going Back to a tool does not replay its reveal. */
const revealedAnswers = new Set<string>();
const answerKey = (draft: NonNullable<DraftItem["draft"]>) => `${draft.id}:${draft.image_path ?? ""}`;

interface Reveal {
  /** The fields the AI's answer is filling in right now, in the order they appear. */
  fields: DraftField[];
  /** What the AI recognised, shown as chips on the photo. */
  labels: string[];
}
const NO_REVEAL: Reveal = { fields: [], labels: [] };

const revealOf = (item: DraftItem, eligible: (field: DraftField) => boolean): Reveal => {
  const draft = item.draft;
  if (!draft || isChecking(item) || revealedAnswers.has(answerKey(draft))) return NO_REVEAL;
  const incoming = fieldsOf(draft);
  const filledByAi = draft.ai_filled ?? [];
  const fields = DRAFT_FIELDS.filter((field) => filledByAi.includes(field) && !!incoming[field] && eligible(field));
  const power = incoming.power_source;
  const labels =
    item.stage === "ready"
      ? [
          fields.includes("name") ? incoming.name : null,
          fields.includes("brand") ? incoming.brand : null,
          fields.includes("power_source") && power
            ? (toolPowerSourceLabels[power as keyof typeof toolPowerSourceLabels] ?? power)
            : null,
        ]
          .filter((label): label is string => !!label)
          .slice(0, MAX_LABEL_CHIPS)
      : [];
  return fields.length > 0 ? { fields, labels } : NO_REVEAL;
};

const AiMark = ({ delay }: { delay?: number | undefined }) => (
  <span
    className={cn("inline-flex items-center text-brand", delay !== undefined && "calm-pop")}
    style={delay === undefined ? undefined : calm(delay, FIELD_MS)}
    title="Filled by AI"
  >
    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
    <span className="sr-only">Filled by AI</span>
  </span>
);

const FieldLabel = ({
  ai,
  delay,
  htmlFor,
  children,
}: {
  ai: boolean;
  delay: number | undefined;
  htmlFor?: string;
  children: ReactNode;
}) => (
  <div className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
    {htmlFor ? <label htmlFor={htmlFor}>{children}</label> : <span>{children}</span>}
    {ai && <AiMark delay={delay} />}
  </div>
);

const SECTIONS: Array<{ field: DraftField; label: string; placeholder: string; single?: boolean }> = [
  { field: "short_description", label: "Short description", placeholder: "One line, shown on cards and in search", single: true },
  { field: "common_uses", label: "Common uses", placeholder: "One per line, e.g.\n- Drilling holes in wood" },
  { field: "how_to_use", label: "How to use", placeholder: "One step per line" },
  { field: "common_projects", label: "Common projects", placeholder: "One per line, e.g.\n- Hanging shelves" },
  { field: "safety_tips", label: "Safety tips", placeholder: "One per line, e.g.\n- Wear safety glasses" },
];

/** One tool at a time: the photo, what the AI filled in, and everything the owner can change. */
export const ReviewCard = ({ item, position, total, isLast, categories, groups, onBack, onDone }: ReviewCardProps) => {
  const { retake } = useAddTools();
  const formId = useId();
  const [values, setValues] = useState<DraftFields>(() => fieldsOf(item.draft));
  const [hidden, setHidden] = useState<string[]>(() => item.draft?.hidden_group_ids ?? []);
  const [openSections, setOpenSections] = useState<DraftField[]>([]);
  const [errors, setErrors] = useState<Partial<Record<DraftField, string>>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "skip" | null>(null);
  const touched = useRef(new Set<DraftField>());
  // A tool that was already checked reveals its answer the first time its card opens.
  const [{ fields: reveal, labels }, setRevealing] = useState<Reveal>(() => revealOf(item, () => true));
  const valuesRef = useRef(values);
  valuesRef.current = values;
  const photoRef = useRef<HTMLImageElement>(null);
  const segmentRef = useRef<HTMLSpanElement>(null);

  const pending = isChecking(item);
  const stored = fieldsOf(item.draft);
  const aiFilled = item.draft?.ai_filled ?? [];
  const isAi = (field: DraftField) => !!values[field] && aiFilled.includes(field) && values[field] === stored[field];
  const unsure = item.stage === "unsure";
  const suggestions = unsure ? alternativesOf(item.draft) : [];

  // When the AI answers, its values drop into the fields that are still empty and untouched.
  useEffect(() => {
    const incoming = fieldsOf(item.draft);
    const current = valuesRef.current;
    const arriving = DRAFT_FIELDS.filter(
      (field) => !touched.current.has(field) && !current[field]?.trim() && !!incoming[field],
    );
    if (arriving.length > 0) {
      setValues((before) => {
        const next = { ...before };
        for (const field of arriving) if (!before[field]?.trim()) next[field] = incoming[field];
        return next;
      });
    }

    // The first time an answer is on screen, the fields it filled are revealed one after another.
    const next = revealOf(
      item,
      (field) => !touched.current.has(field) && (arriving.includes(field) || current[field] === incoming[field]),
    );
    if (item.draft && !isChecking(item)) revealedAnswers.add(answerKey(item.draft));
    if (next !== NO_REVEAL) setRevealing(next);
  }, [item, item.draft]);

  // The reveal classes come off when it is over, so later taps on a chip do not replay it.
  useEffect(() => {
    if (reveal.length === 0) return;
    const timer = setTimeout(() => setRevealing((now) => ({ ...now, fields: [] })), MOMENT_MS.fieldsFill + 50);
    return () => clearTimeout(timer);
  }, [reveal]);

  /** When this field's part of the reveal starts, or undefined when it is not being revealed. */
  const revealDelay = (field: DraftField) => {
    const index = reveal.indexOf(field);
    return index < 0 ? undefined : fieldDelay(index);
  };
  const fieldMotion = (field: DraftField) => {
    const delay = revealDelay(field);
    return delay === undefined ? {} : { className: "calm-field bg-card", style: calm(delay, FIELD_MS) };
  };
  const shimmer = (field: DraftField) => {
    const delay = revealDelay(field);
    return delay === undefined ? null : (
      <span className="calm-shimmer" style={{ animationDelay: `0ms, ${delay}ms` }} aria-hidden="true" />
    );
  };
  const chipMotion = (field: DraftField, active: boolean) => {
    const delay = revealDelay(field);
    return active && delay !== undefined ? { className: "calm-chip-on", style: calm(delay, FIELD_MS) } : {};
  };

  const set = (field: DraftField, value: string | null) => {
    touched.current.add(field);
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const pickSuggestion = (suggestion: AnalysisAlternative) => {
    set("name", suggestion.tool_name);
    if (suggestion.tool_type && !touched.current.has("tool_type")) {
      setValues((current) => ({ ...current, tool_type: suggestion.tool_type ?? current.tool_type }));
    }
  };

  const onRetake = () => {
    // The old photo's answers go; anything typed by hand stays.
    setValues((current) => {
      const next = { ...current };
      for (const field of DRAFT_FIELDS) if (isAi(field)) next[field] = null;
      return next;
    });
    retake(item.key);
  };

  const save = async () => {
    const found: Partial<Record<DraftField, string>> = {};
    if ((values.name?.trim().length ?? 0) < 2) found.name = "Give the tool a name of at least 2 characters.";
    if (!values.category_id) found.category_id = "Choose a category.";
    setErrors(found);
    if (Object.keys(found).length > 0) {
      document.getElementById(`${formId}-${found.name ? "name" : "category"}`)?.focus();
      return;
    }
    setBusy("save");
    setProblem(null);
    // Measured now: once the tool is saved this card is already gone.
    const photo = photoRef.current?.getBoundingClientRect();
    const segment = segmentRef.current?.getBoundingClientRect();
    const result = await publish(item.key, values, hidden);
    setBusy(null);
    if (!result.ok) {
      setProblem(result.message);
      return;
    }
    toast({ title: `${values.name?.trim()} added`, variant: "ink" });
    // The photo shrinks into this tool's progress segment while the next tool is already usable.
    if (!isLast && photo && segment && item.previewUrl) {
      const [start, length] = PARTS.toolAdded.flight;
      void fly({
        node: photoCopy(item.previewUrl, "28px"),
        from: photo,
        to: new DOMRect(segment.left + segment.width / 2 - 14, segment.top + segment.height / 2 - 14, 28, 28),
        ms: length,
        delay: start,
        easing: EASE.overshoot,
      });
    }
    onDone();
  };

  const skipIt = async () => {
    setBusy("skip");
    await skip(item.key, values, hidden);
    setBusy(null);
    onDone();
  };

  const back = () => {
    void saveFields(item.key, values, hidden);
    onBack();
  };

  const labelProps = (field: DraftField) => ({ ai: isAi(field), delay: revealDelay(field) });

  // While the AI is still looking, an empty field shows a soft bar; typing is possible straight away.
  const Waiting = ({ field }: { field: DraftField }) =>
    pending && !values[field] ? (
      <span
        className="pointer-events-none absolute left-4 top-1/2 h-2.5 w-24 -translate-y-1/2 animate-pulse rounded-full bg-muted"
        aria-hidden="true"
      />
    ) : null;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center">
        <button
          type="button"
          onClick={back}
          className="min-h-11 justify-self-start rounded-md pr-2 text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
        >
          Back
        </button>
        <h2 className="text-base font-extrabold">{total > 1 ? `Tool ${position} of ${total}` : "Add a tool"}</h2>
        {item.draft || !item.manual ? (
          <button
            type="button"
            onClick={skipIt}
            disabled={busy !== null || !item.draft}
            className="min-h-11 justify-self-end rounded-md pl-2 text-sm font-semibold text-brand-strong underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50"
          >
            Skip
          </button>
        ) : (
          <span />
        )}
      </div>

      {total > 1 && (
        <div className="flex gap-1.5" role="img" aria-label={`Tool ${position} of ${total}`}>
          {Array.from({ length: total }, (_, index) => (
            <span key={index} className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
              {index < position && (
                <span
                  ref={index === position - 1 ? segmentRef : undefined}
                  className={cn("block h-full rounded-full bg-brand", index === position - 1 && "calm-seg")}
                />
              )}
            </span>
          ))}
        </div>
      )}

      {item.previewUrl ? (
        <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] bg-muted">
          <img ref={photoRef} src={item.previewUrl} alt="Your photo of the tool" className="h-full w-full object-cover" />
          {pending && <ScanOverlay />}
          {labels.length > 0 && !pending && (
            <ul className="pointer-events-none absolute left-3 top-3 flex max-w-[85%] flex-wrap gap-1.5" aria-hidden="true">
              {labels.map((label, index) => (
                <li
                  key={label}
                  className="calm-rise rounded-full bg-card/95 px-2.5 py-1 text-xs font-bold text-foreground shadow-card"
                  style={calm(labelChipDelay(index), LABEL_CHIP_MS)}
                >
                  {label}
                </li>
              ))}
            </ul>
          )}
          <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-between gap-2">
            <button
              type="button"
              onClick={onRetake}
              disabled={pending}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold shadow-card focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
            >
              <Camera className="h-4 w-4" aria-hidden="true" /> Retake
            </button>
            {item.stage === "ready" && item.draft?.ai_confidence != null && aiFilled.length > 0 && (
              <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-brand px-3 text-xs font-bold text-brand-foreground">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> AI filled · {item.draft.ai_confidence}% sure
              </span>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => retake(item.key)}
          className="flex min-h-24 w-full flex-col items-center justify-center gap-1 rounded-[28px] border border-dashed border-muted-foreground/40 bg-card text-sm font-semibold text-muted-foreground hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
        >
          <Camera className="h-5 w-5" aria-hidden="true" />
          Add a photo and let AI fill in the details
        </button>
      )}

      <div aria-live="polite">
        {pending ? (
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl bg-brand-soft p-4 text-sm text-brand-strong">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            <p>
              <span className="font-bold">Identifying your tool… about 5 seconds.</span> You can start typing; the AI
              won't overwrite what you enter.
            </p>
          </div>
        ) : unsure ? (
          <UnsureFlag />
        ) : item.stage === "failed" || item.stage === "error" ? (
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border border-amber/50 bg-amber-soft p-4 text-sm text-warning">
            <AlertCircle className="mt-0.5 h-5 w-5 text-amber" aria-hidden="true" />
            <div className="space-y-2">
              <p>
                <span className="font-bold">We couldn't read this photo.</span> Fill in the details yourself, or try
                again.
              </p>
              {item.draft && (
                <Button type="button" variant="outline" size="sm" className="h-11" onClick={() => void checkAgain(item.key)}>
                  Try again
                </Button>
              )}
            </div>
          </div>
        ) : null}
      </div>

      <form
        className="space-y-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div>
          <FieldLabel {...labelProps("name")} htmlFor={`${formId}-name`}>
            Name
          </FieldLabel>
          <div {...fieldMotion("name")} className={cn("relative", fieldMotion("name").className)}>
            <Input
              id={`${formId}-name`}
              value={values.name ?? ""}
              onChange={(event) => set("name", event.target.value)}
              placeholder={pending ? "" : unsure ? "What is it?" : "e.g. Hammer drill"}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? `${formId}-name-error` : undefined}
              className={cn("h-12", unsure && !values.name && "border-amber bg-amber-soft")}
            />
            <Waiting field="name" />
            {shimmer("name")}
          </div>
          {errors.name && (
            <p id={`${formId}-name-error`} className="mt-1.5 text-sm font-medium text-destructive">
              {errors.name}
            </p>
          )}
          {suggestions.length > 0 && (
            <div className="mt-2.5">
              <NameSuggestions suggestions={suggestions} selected={values.name} onPick={pickSuggestion} />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel {...labelProps("brand")} htmlFor={`${formId}-brand`}>
              Brand
            </FieldLabel>
            <div {...fieldMotion("brand")} className={cn("relative", fieldMotion("brand").className)}>
              <Input
                id={`${formId}-brand`}
                value={values.brand ?? ""}
                onChange={(event) => set("brand", event.target.value)}
                placeholder={pending ? "" : "Optional"}
                maxLength={100}
                className="h-12"
              />
              <Waiting field="brand" />
              {shimmer("brand")}
            </div>
          </div>
          <div>
            <FieldLabel {...labelProps("tool_type")} htmlFor={`${formId}-type`}>
              Tool type
            </FieldLabel>
            <div
              {...fieldMotion("tool_type")}
              className={cn("rounded-md", unsure && !values.tool_type && "ring-1 ring-amber", fieldMotion("tool_type").className)}
            >
              <ToolTypeSelect
                id={`${formId}-type`}
                value={values.tool_type}
                onChange={(slug) => set("tool_type", slug ?? null)}
                placeholder="Choose"
              />
            </div>
          </div>
        </div>

        <div>
          <FieldLabel {...labelProps("category_id")} htmlFor={`${formId}-category`}>
            Category
          </FieldLabel>
          <div {...fieldMotion("category_id")}>
          <Select value={values.category_id ?? ""} onValueChange={(value) => set("category_id", value)}>
            <SelectTrigger
              id={`${formId}-category`}
              className="h-12"
              aria-invalid={!!errors.category_id}
              aria-describedby={errors.category_id ? `${formId}-category-error` : undefined}
            >
              <SelectValue placeholder="Choose a category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          </div>
          {errors.category_id && (
            <p id={`${formId}-category-error`} className="mt-1.5 text-sm font-medium text-destructive">
              {errors.category_id}
            </p>
          )}
        </div>

        <div>
          <FieldLabel {...labelProps("condition")}>Condition</FieldLabel>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Condition">
            {Object.entries(toolConditionLabels).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={values.condition === value}
                onClick={() => set("condition", values.condition === value ? null : value)}
                {...chipMotion("condition", values.condition === value)}
                className={cn(chip(values.condition === value), chipMotion("condition", values.condition === value).className)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <FieldLabel {...labelProps("power_source")}>Power</FieldLabel>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Power">
            {Object.keys(toolPowerSourceLabels).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={values.power_source === value}
                onClick={() => set("power_source", values.power_source === value ? null : value)}
                {...chipMotion("power_source", values.power_source === value)}
                className={cn(chip(values.power_source === value), chipMotion("power_source", values.power_source === value).className)}
              >
                <PowerSourceIcon source={value} showLabel />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-muted-foreground">More details</p>
          {SECTIONS.map(({ field, label, placeholder, single }) => {
            const open = openSections.includes(field);
            const preview = values[field]?.replace(/^[-•]\s*/gm, "").split("\n").filter(Boolean).join(" · ");
            return (
              <div key={field} className="rounded-2xl bg-card shadow-card">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`${formId}-${field}`}
                  onClick={() =>
                    setOpenSections((current) => (open ? current.filter((f) => f !== field) : [...current, field]))
                  }
                  className="grid min-h-12 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-4 py-2 text-left focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-sm font-semibold">
                      {label} {isAi(field) && <AiMark delay={revealDelay(field)} />}
                    </span>
                    {!open && (
                      <span className="block truncate text-sm text-muted-foreground">
                        {preview || (pending ? "Waiting for the AI…" : "Empty")}
                      </span>
                    )}
                  </span>
                  <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden="true" />
                </button>
                {open && (
                  <div id={`${formId}-${field}`} className="px-3 pb-3">
                    {single ? (
                      <Input
                        aria-label={label}
                        value={values[field] ?? ""}
                        onChange={(event) => set(field, event.target.value)}
                        placeholder={placeholder}
                        maxLength={200}
                        className="h-12"
                      />
                    ) : (
                      <Textarea
                        aria-label={label}
                        value={values[field] ?? ""}
                        onChange={(event) => set(field, event.target.value)}
                        placeholder={placeholder}
                        className="min-h-[110px]"
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div>
          <p className="mb-1.5 text-sm font-semibold text-muted-foreground">Who can see it</p>
          <VisibilityPicker groups={groups} hidden={hidden} onChange={setHidden} />
        </div>

        {problem && (
          <p role="alert" className="rounded-2xl bg-danger-soft p-4 text-sm font-medium text-danger">
            {problem}
          </p>
        )}

        <Button type="submit" variant="action" className="h-14 w-full rounded-full text-base" disabled={busy !== null}>
          {busy === "save" ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Check className="h-5 w-5" aria-hidden="true" />}
          {total <= 1 ? "Save tool" : isLast ? "Save & finish" : "Save & next"}
        </Button>
      </form>
    </div>
  );
};
