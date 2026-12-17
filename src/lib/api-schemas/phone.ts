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
