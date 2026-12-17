// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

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
