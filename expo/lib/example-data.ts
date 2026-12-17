// Example tools and loans shown until the app is connected to an account.
export type ToolStatus = "available" | "lent";
export type Tool = {
  id: string;
  name: string;
  toolType: string | null;
  typeLabel: string | null;
  owner: string;
  mine: boolean;
  status: ToolStatus;
  description: string;
};

export type ActivityKind = "borrowing" | "lending" | "request";
export type ActivityStatus = "picked_up" | "return_pending" | "pending";
export type Activity = {
  id: string;
  kind: ActivityKind;
  toolId: string;
  person: string;
  status: ActivityStatus;
  /** Days from today; negative means the due date has passed. */
  dueInDays: number;
};

export const tools: Tool[] = [
  { id: "t1", name: "Circular saw", toolType: "circular_saw", typeLabel: "Circular saw", owner: "You", mine: true, status: "lent", description: "Corded, with a fine blade fitted." },
  { id: "t2", name: "Big hammer drill", toolType: "hammer_drill", typeLabel: "Hammer drill", owner: "You", mine: true, status: "lent", description: "Comes with masonry and wood bits." },
  { id: "t3", name: "Claw hammer", toolType: "claw_hammer", typeLabel: "Claw hammer", owner: "You", mine: true, status: "available", description: "A good all-round hammer." },
  { id: "t4", name: "Workshop table saw", toolType: "table_saw", typeLabel: "Table saw", owner: "You", mine: true, status: "available", description: "Heavy. Needs two people to carry." },
  { id: "t5", name: "Grandpa's hand plane", toolType: null, typeLabel: null, owner: "You", mine: true, status: "available", description: "Old but sharp." },
  { id: "t6", name: "Miter saw", toolType: "miter_saw", typeLabel: "Miter saw", owner: "Daniel Reyes", mine: false, status: "lent", description: "Cuts clean angles for trim and frames." },
  { id: "t7", name: "Paint sprayer", toolType: "paint_sprayer", typeLabel: "Paint sprayer", owner: "Tom Becker", mine: false, status: "available", description: "Rinse it well after use." },
];

export const activities: Activity[] = [
  { id: "a1", kind: "borrowing", toolId: "t6", person: "Daniel Reyes", status: "picked_up", dueInDays: -2 },
  { id: "a2", kind: "lending", toolId: "t1", person: "Maya Okafor", status: "return_pending", dueInDays: 1 },
  { id: "a3", kind: "lending", toolId: "t2", person: "Priya Nair", status: "picked_up", dueInDays: 4 },
  { id: "a4", kind: "request", toolId: "t7", person: "Tom Becker", status: "pending", dueInDays: 9 },
];

export function toolById(id: string): Tool | undefined {
  return tools.find((tool) => tool.id === id);
}

export const me = { name: "Sam Carter", email: "sam@example.com" };

export type Group = { id: string; name: string; description: string; members: string[]; toolIds: string[] };
export const groups: Group[] = [
  {
    id: "g1",
    name: "Maple Street neighbours",
    description: "The houses around the corner shop.",
    members: ["Sam Carter", "Daniel Reyes", "Maya Okafor", "Priya Nair", "Tom Becker"],
    toolIds: ["t6", "t7", "t1", "t2", "t3"],
  },
  {
    id: "g2",
    name: "Allotment friends",
    description: "Plot holders on the east side.",
    members: ["Sam Carter", "Maya Okafor", "Tom Becker"],
    toolIds: ["t7", "t4"],
  },
];

export function groupById(id: string): Group | undefined {
  return groups.find((group) => group.id === id);
}

export type RequestStatus = "pending" | "approved" | "declined";
export type ToolRequest = {
  id: string;
  direction: "sent" | "received";
  toolId: string;
  person: string;
  fromInDays: number;
  toInDays: number;
  status: RequestStatus;
};
export const requests: ToolRequest[] = [
  { id: "r1", direction: "sent", toolId: "t7", person: "Tom Becker", fromInDays: 9, toInDays: 11, status: "pending" },
  { id: "r2", direction: "sent", toolId: "t6", person: "Daniel Reyes", fromInDays: -6, toInDays: -2, status: "approved" },
  { id: "r3", direction: "received", toolId: "t3", person: "Priya Nair", fromInDays: 5, toInDays: 7, status: "pending" },
  { id: "r4", direction: "received", toolId: "t4", person: "Daniel Reyes", fromInDays: 12, toInDays: 13, status: "pending" },
  { id: "r5", direction: "received", toolId: "t1", person: "Maya Okafor", fromInDays: -4, toInDays: 1, status: "approved" },
];

export type ProjectToolState = "have" | "can_borrow" | "requested" | "missing";
export type Project = {
  id: string;
  name: string;
  status: "Planning" | "In progress";
  startInDays: number;
  endInDays: number;
  tools: { label: string; state: ProjectToolState; note?: string }[];
};
export const projects: Project[] = [
  {
    id: "p1",
    name: "Build a 4x8 raised garden bed",
    status: "Planning",
    startInDays: 9,
    endInDays: 10,
    tools: [
      { label: "Circular saw", state: "have" },
      { label: "Hammer drill", state: "have" },
      { label: "Claw hammer", state: "have" },
      { label: "Paint sprayer", state: "requested", note: "from Tom Becker" },
      { label: "Miter saw", state: "can_borrow", note: "Daniel Reyes has one" },
      { label: "Post hole digger", state: "missing" },
    ],
  },
  {
    id: "p2",
    name: "Repaint the garden fence",
    status: "In progress",
    startInDays: -1,
    endInDays: 3,
    tools: [
      { label: "Paint sprayer", state: "requested", note: "from Tom Becker" },
      { label: "Claw hammer", state: "have" },
    ],
  },
];
