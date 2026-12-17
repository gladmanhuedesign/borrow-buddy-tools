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
