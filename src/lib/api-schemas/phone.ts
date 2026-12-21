import { z } from "zod/v4";

// What the phone app receives. Field names here are the contract installed builds rely on.

export const PhoneTool = z.object({
  id: z.string(),
  name: z.string(),
  toolType: z.string().nullable(),
  typeLabel: z.string().nullable(),
  description: z.string(),
  status: z.string(),
  /** The tool's own photo, else its tool type's stand-in, else null. */
  photoUrl: z.string().nullable(),
  ownerId: z.string(),
  ownerName: z.string(),
  mine: z.boolean(),
});

export const PhoneLoan = z.object({
  personName: z.string(),
  heldByMe: z.boolean(),
  status: z.string(),
  endDate: z.string(),
  overdue: z.boolean(),
});

export const PhoneRequest = z.object({
  id: z.string(),
  /** True when the signed-in person asked for the tool; false when it is their tool. */
  sentByMe: z.boolean(),
  status: z.string(),
  statusLabel: z.string(),
  overdue: z.boolean(),
  startDate: z.string(),
  endDate: z.string(),
  personName: z.string(),
  tool: PhoneTool,
  canAnswer: z.boolean(),
  canCancel: z.boolean(),
  canConfirmPickup: z.boolean(),
  canStartReturn: z.boolean(),
  canConfirmReturn: z.boolean(),
});

export const PhoneMember = z.object({ id: z.string(), name: z.string(), role: z.string() });

export const PhoneGroupSummary = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  memberCount: z.number(),
  toolCount: z.number(),
  memberNames: z.array(z.string()),
});

export const PhoneGroup = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  members: z.array(PhoneMember),
  tools: z.array(PhoneTool),
});

export const PhoneProjectTool = z.object({
  id: z.string(),
  label: z.string(),
  required: z.boolean(),
  ready: z.boolean(),
  statusLabel: z.string(),
  note: z.string().nullable(),
});

export const PhoneProject = z.object({
  id: z.string(),
  name: z.string(),
  statusLabel: z.string(),
  dates: z.string(),
  ready: z.number(),
  total: z.number(),
  tools: z.array(PhoneProjectTool),
});

export const PhoneMe = z.object({
  id: z.string(),
  displayName: z.string(),
  toolCount: z.number(),
  groupCount: z.number(),
});

// A photographed tool that its owner has not reviewed yet. Only its owner ever receives one.
const draftText = z.string().nullable();

export const PhoneDraftFields = z.object({
  name: draftText,
  brand: draftText,
  toolType: draftText,
  categoryId: draftText,
  condition: draftText,
  powerSource: draftText,
  shortDescription: draftText,
  commonUses: draftText,
  howToUse: draftText,
  commonProjects: draftText,
  safetyTips: draftText,
});

export const PhoneDraft = PhoneDraftFields.extend({
  id: z.string(),
  batchId: z.string(),
  position: z.number(),
  /** checking, ready, unsure (the AI was under the threshold), failed or skipped. */
  status: z.string(),
  photoUrl: z.string().nullable(),
  /** 0 to 100, null until the photo was checked. */
  confidence: z.number().nullable(),
  /** Up to three names to tap when the AI was unsure. */
  suggestions: z.array(z.object({ name: z.string(), toolType: z.string().nullable() })),
  /** Field names (as in this object) whose value came from the AI. */
  aiFilled: z.array(z.string()),
  hiddenGroupIds: z.array(z.string()),
});

const Option = z.object({ value: z.string(), label: z.string() });

export const PhoneToolOptions = z.object({
  categories: z.array(z.object({ id: z.string(), name: z.string() })),
  toolTypes: z.array(Option),
  conditions: z.array(Option),
  powerSources: z.array(Option),
  groups: z.array(z.object({ id: z.string(), name: z.string() })),
});

export const PhoneMessage = z.object({
  id: z.string(),
  text: z.string(),
  /** Written by the signed-in person. */
  mine: z.boolean(),
  senderName: z.string(),
  createdAt: z.string(),
});

/** One request with what its own page shows. */
export const PhoneRequestPage = z.object({
  request: PhoneRequest,
  /** The note the borrower wrote when asking. */
  note: z.string().nullable(),
  /** True while the borrower has not yet seen that this request was approved. */
  approvalUnseen: z.boolean(),
});
