// The photo rule is shared with the backend so the app's tests cover the same code.
export {
  pickToolPhoto,
  overLimit,
  stockImagePrompt,
  STOCK_IMAGE_BUCKET,
  STOCK_IMAGE_LIMITS,
} from "../../supabase/functions/_shared/stockImage";
export type { ToolPhoto, ToolPhotoSource } from "../../supabase/functions/_shared/stockImage";
