// The draft rules are shared with the backend so the app's tests cover the same code.
export {
  DRAFT_CONDITIONS,
  DRAFT_FIELDS,
  DRAFT_POWER_SOURCES,
  LOW_CONFIDENCE_THRESHOLD,
  emptyDraftFields,
  isUnsure,
  mergeAnalysis,
  normalizeConfidence,
} from "../../supabase/functions/_shared/draftRules";
export type {
  AnalysisAlternative,
  CategoryOption,
  DraftField,
  DraftFields,
  MergeResult,
  ToolAnalysis,
} from "../../supabase/functions/_shared/draftRules";
