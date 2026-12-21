import { AlertCircle } from "lucide-react";
import type { AnalysisAlternative } from "@/utils/draftRules";
import { FIELD_STAGGER_MS, calm } from "@/utils/motionTimings";

/** Amber notice shown when the AI's answer is only a guess. */
export const UnsureFlag = () => (
  <div className="calm-fade grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border border-amber/50 bg-amber-soft p-4" role="status">
    <AlertCircle className="mt-0.5 h-5 w-5 text-amber" aria-hidden="true" />
    <p className="text-sm text-warning">
      <span className="font-bold">The AI isn't sure about this one.</span> Pick a name or type your own. Fields it's
      unsure of are marked.
    </p>
  </div>
);

/** The names the AI thinks it could be; tapping one fills in the name (and its tool type). */
export const NameSuggestions = ({
  suggestions,
  selected,
  onPick,
}: {
  suggestions: AnalysisAlternative[];
  selected: string | null;
  onPick: (suggestion: AnalysisAlternative) => void;
}) => {
  if (suggestions.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested names">
      {suggestions.map((suggestion, index) => {
        const active = selected?.trim().toLowerCase() === suggestion.tool_name.toLowerCase();
        return (
          <button
            key={suggestion.tool_name}
            type="button"
            aria-pressed={active}
            onClick={() => onPick(suggestion)}
            style={calm(index * FIELD_STAGGER_MS)}
            className={
              active
                ? "calm-rise min-h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                : "calm-rise min-h-11 rounded-full border border-amber/60 bg-card px-4 text-sm font-semibold text-foreground hover:bg-amber-soft focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
            }
          >
            {suggestion.tool_name}
          </button>
        );
      })}
    </div>
  );
};
