// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface AnalyzeToolDraftInput {
  id: string;
}
export interface AnalyzeToolDraftOutput {
  name: string | null;
  brand: string | null;
  toolType: string | null;
  categoryId: string | null;
  condition: string | null;
  powerSource: string | null;
  shortDescription: string | null;
  commonUses: string | null;
  howToUse: string | null;
  commonProjects: string | null;
  safetyTips: string | null;
  id: string;
  batchId: string;
  position: number;
  status: string;
  photoUrl: string | null;
  confidence: number | null;
  suggestions: {
    name: string;
    toolType: string | null;
  }[];
  aiFilled: string[];
  hiddenGroupIds: string[];
}
/** Asks the photo scanner to identify a draft's photo; it never overwrites a field already filled in. */
export function analyzeToolDraft(input: AnalyzeToolDraftInput): Promise<AnalyzeToolDraftOutput> {
  const { id, ...rest } = input;
  return api.post<AnalyzeToolDraftOutput>(`/api/public/tool-drafts/${encodeURIComponent(String(id))}/analyze`, rest);
}

export interface CreateToolDraftInput {
  batchId: string;
  position: number;
  photoBase64?: string;
}
export interface CreateToolDraftOutput {
  name: string | null;
  brand: string | null;
  toolType: string | null;
  categoryId: string | null;
  condition: string | null;
  powerSource: string | null;
  shortDescription: string | null;
  commonUses: string | null;
  howToUse: string | null;
  commonProjects: string | null;
  safetyTips: string | null;
  id: string;
  batchId: string;
  position: number;
  status: string;
  photoUrl: string | null;
  confidence: number | null;
  suggestions: {
    name: string;
    toolType: string | null;
  }[];
  aiFilled: string[];
  hiddenGroupIds: string[];
}
export function createToolDraft(input: CreateToolDraftInput): Promise<CreateToolDraftOutput> {
  return api.post<CreateToolDraftOutput>(`/api/public/tool-drafts`, input);
}

export interface DeleteToolDraftInput {
  id: string;
}
export interface DeleteToolDraftOutput {
  deleted: boolean;
}
export function deleteToolDraft(input: DeleteToolDraftInput): Promise<DeleteToolDraftOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteToolDraftOutput>(`/api/public/tool-drafts/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetGroupInput {
  id: string;
}
export interface GetGroupOutput {
  id: string;
  name: string;
  description: string;
  members: {
    id: string;
    name: string;
    role: string;
  }[];
  tools: {
    id: string;
    name: string;
    toolType: string | null;
    typeLabel: string | null;
    description: string;
    status: string;
    photoUrl: string | null;
    ownerId: string;
    ownerName: string;
    mine: boolean;
  }[];
}
export function getGroup(input: GetGroupInput): Promise<GetGroupOutput> {
  const { id, ...rest } = input;
  return api.get<GetGroupOutput>(`/api/public/groups/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetMeOutput {
  id: string;
  displayName: string;
  toolCount: number;
  groupCount: number;
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`);
}

export interface GetToolInput {
  id: string;
}
export interface GetToolOutput {
  tool: {
    id: string;
    name: string;
    toolType: string | null;
    typeLabel: string | null;
    description: string;
    status: string;
    photoUrl: string | null;
    ownerId: string;
    ownerName: string;
    mine: boolean;
  };
  loan: {
    personName: string;
    heldByMe: boolean;
    status: string;
    endDate: string;
    overdue: boolean;
  } | null;
}
export function getTool(input: GetToolInput): Promise<GetToolOutput> {
  const { id, ...rest } = input;
  return api.get<GetToolOutput>(`/api/public/tools/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetToolDraftInput {
  id: string;
}
export interface GetToolDraftOutput {
  name: string | null;
  brand: string | null;
  toolType: string | null;
  categoryId: string | null;
  condition: string | null;
  powerSource: string | null;
  shortDescription: string | null;
  commonUses: string | null;
  howToUse: string | null;
  commonProjects: string | null;
  safetyTips: string | null;
  id: string;
  batchId: string;
  position: number;
  status: string;
  photoUrl: string | null;
  confidence: number | null;
  suggestions: {
    name: string;
    toolType: string | null;
  }[];
  aiFilled: string[];
  hiddenGroupIds: string[];
}
export function getToolDraft(input: GetToolDraftInput): Promise<GetToolDraftOutput> {
  const { id, ...rest } = input;
  return api.get<GetToolDraftOutput>(`/api/public/tool-drafts/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetToolOptionsOutput {
  categories: {
    id: string;
    name: string;
  }[];
  toolTypes: {
    value: string;
    label: string;
  }[];
  conditions: {
    value: string;
    label: string;
  }[];
  powerSources: {
    value: string;
    label: string;
  }[];
  groups: {
    id: string;
    name: string;
  }[];
}
/** The choices on the tool review card, with the same labels as the website. */
export function getToolOptions(): Promise<GetToolOptionsOutput> {
  return api.get<GetToolOptionsOutput>(`/api/public/tool-options`);
}

export interface ListGroupsOutput {
  groups: {
    id: string;
    name: string;
    description: string;
    memberCount: number;
    toolCount: number;
    memberNames: string[];
  }[];
}
export function listGroups(): Promise<ListGroupsOutput> {
  return api.get<ListGroupsOutput>(`/api/public/groups`);
}

export interface ListMyToolsOutput {
  tools: {
    id: string;
    name: string;
    toolType: string | null;
    typeLabel: string | null;
    description: string;
    status: string;
    photoUrl: string | null;
    ownerId: string;
    ownerName: string;
    mine: boolean;
  }[];
}
export function listMyTools(): Promise<ListMyToolsOutput> {
  return api.get<ListMyToolsOutput>(`/api/public/tools`);
}

export interface ListProjectsOutput {
  projects: {
    id: string;
    name: string;
    statusLabel: string;
    dates: string;
    ready: number;
    total: number;
    tools: {
      id: string;
      label: string;
      required: boolean;
      ready: boolean;
      statusLabel: string;
      note: string | null;
    }[];
  }[];
}
export function listProjects(): Promise<ListProjectsOutput> {
  return api.get<ListProjectsOutput>(`/api/public/projects`);
}

export interface ListRequestsOutput {
  requests: {
    id: string;
    sentByMe: boolean;
    status: string;
    statusLabel: string;
    overdue: boolean;
    startDate: string;
    endDate: string;
    personName: string;
    tool: {
      id: string;
      name: string;
      toolType: string | null;
      typeLabel: string | null;
      description: string;
      status: string;
      photoUrl: string | null;
      ownerId: string;
      ownerName: string;
      mine: boolean;
    };
    canAnswer: boolean;
    canCancel: boolean;
    canConfirmPickup: boolean;
    canStartReturn: boolean;
    canConfirmReturn: boolean;
  }[];
}
export function listRequests(): Promise<ListRequestsOutput> {
  return api.get<ListRequestsOutput>(`/api/public/requests`);
}

export interface ListToolDraftsOutput {
  drafts: {
    name: string | null;
    brand: string | null;
    toolType: string | null;
    categoryId: string | null;
    condition: string | null;
    powerSource: string | null;
    shortDescription: string | null;
    commonUses: string | null;
    howToUse: string | null;
    commonProjects: string | null;
    safetyTips: string | null;
    id: string;
    batchId: string;
    position: number;
    status: string;
    photoUrl: string | null;
    confidence: number | null;
    suggestions: {
      name: string;
      toolType: string | null;
    }[];
    aiFilled: string[];
    hiddenGroupIds: string[];
  }[];
}
export function listToolDrafts(): Promise<ListToolDraftsOutput> {
  return api.get<ListToolDraftsOutput>(`/api/public/tool-drafts`);
}

export interface PublishToolDraftInput {
  name: string | null;
  brand: string | null;
  toolType: string | null;
  categoryId: string | null;
  condition: string | null;
  powerSource: string | null;
  shortDescription: string | null;
  commonUses: string | null;
  howToUse: string | null;
  commonProjects: string | null;
  safetyTips: string | null;
  id: string;
  /**
   * @maxItems 200
   */
  hiddenGroupIds: string[];
}
export interface PublishToolDraftOutput {
  toolId: string;
  name: string;
}
/** Saves the reviewed fields and turns the draft into a tool. */
export function publishToolDraft(input: PublishToolDraftInput): Promise<PublishToolDraftOutput> {
  const { id, ...rest } = input;
  return api.post<PublishToolDraftOutput>(`/api/public/tool-drafts/${encodeURIComponent(String(id))}/publish`, rest);
}

export interface UpdateRequestInput {
  id: string;
  action: "approve" | "deny" | "cancel" | "confirm_pickup" | "start_return" | "confirm_return";
}
export interface UpdateRequestOutput {
  id: string;
  sentByMe: boolean;
  status: string;
  statusLabel: string;
  overdue: boolean;
  startDate: string;
  endDate: string;
  personName: string;
  tool: {
    id: string;
    name: string;
    toolType: string | null;
    typeLabel: string | null;
    description: string;
    status: string;
    photoUrl: string | null;
    ownerId: string;
    ownerName: string;
    mine: boolean;
  };
  canAnswer: boolean;
  canCancel: boolean;
  canConfirmPickup: boolean;
  canStartReturn: boolean;
  canConfirmReturn: boolean;
}
export function updateRequest(input: UpdateRequestInput): Promise<UpdateRequestOutput> {
  const { id, ...rest } = input;
  return api.post<UpdateRequestOutput>(`/api/public/requests/${encodeURIComponent(String(id))}`, rest);
}

export interface UpdateToolDraftInput {
  name?: string | null;
  brand?: string | null;
  toolType?: string | null;
  categoryId?: string | null;
  condition?: string | null;
  powerSource?: string | null;
  shortDescription?: string | null;
  commonUses?: string | null;
  howToUse?: string | null;
  commonProjects?: string | null;
  safetyTips?: string | null;
  id: string;
  /**
   * @maxItems 200
   */
  hiddenGroupIds?: string[];
  skipped?: boolean;
  photoBase64?: string;
}
export interface UpdateToolDraftOutput {
  name: string | null;
  brand: string | null;
  toolType: string | null;
  categoryId: string | null;
  condition: string | null;
  powerSource: string | null;
  shortDescription: string | null;
  commonUses: string | null;
  howToUse: string | null;
  commonProjects: string | null;
  safetyTips: string | null;
  id: string;
  batchId: string;
  position: number;
  status: string;
  photoUrl: string | null;
  confidence: number | null;
  suggestions: {
    name: string;
    toolType: string | null;
  }[];
  aiFilled: string[];
  hiddenGroupIds: string[];
}
export function updateToolDraft(input: UpdateToolDraftInput): Promise<UpdateToolDraftOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateToolDraftOutput>(`/api/public/tool-drafts/${encodeURIComponent(String(id))}`, rest);
}
