import { apiFetch } from "@/lib/api";

export const PROPERTY_TYPES = {
  apartment: "Apartment",
  house: "House",
  pg: "PG",
  hostel: "Hostel",
  other: "Other",
} as const;

export type PropertyType = keyof typeof PROPERTY_TYPES;
export type MemberRole = "admin" | "member";
export type LeftReason = "left" | "removed";

export type WorkspaceInput = {
  name: string;
  property_type: PropertyType;
  city: string;
  resident_count: number;
  address: string | null;
};

export type Workspace = WorkspaceInput & { id: string; timezone: string; role: MemberRole };

export type CurrentWorkspace = {
  id: string;
  name: string;
  property_type: PropertyType;
  city: string;
  role: MemberRole;
  member_count: number;
};

export type PastWorkspace = {
  id: string;
  name: string;
  property_type: PropertyType;
  city: string;
  left_at: string;
  left_reason: LeftReason;
  hidden: boolean;
};

export type WorkspaceList = { current: CurrentWorkspace[]; past: PastWorkspace[] };

export type Member = {
  user_id: string;
  name: string;
  avatar_url: string | null;
  role: MemberRole;
  joined_at: string;
};

export type HistoryItem = {
  id: number;
  actor_id: string;
  action: string;
  data: { actor_name: string } & Record<string, unknown>;
  created_at: string;
};

export type HistoryPage = {
  workspace_name: string;
  left_at: string | null;
  left_reason: LeftReason | null;
  items: HistoryItem[];
  next_cursor: number | null;
};

const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export const listWorkspaces = () => apiFetch<WorkspaceList>("/workspaces");
export const createWorkspace = (data: WorkspaceInput) =>
  apiFetch<Workspace>("/workspaces", json("POST", data));
export const getWorkspace = (id: string) => apiFetch<Workspace>(`/workspaces/${id}`);
export const updateWorkspace = (id: string, data: Partial<WorkspaceInput>) =>
  apiFetch<Workspace>(`/workspaces/${id}`, json("PATCH", data));
export const listMembers = (id: string) => apiFetch<Member[]>(`/workspaces/${id}/members`);
export const changeRole = (id: string, userId: string, role: MemberRole) =>
  apiFetch<Member>(`/workspaces/${id}/members/${userId}`, json("PATCH", { role }));
/** Leave the flat (your own id) or remove someone else. */
export const endStay = (id: string, userId: string) =>
  apiFetch<void>(`/workspaces/${id}/members/${userId}`, { method: "DELETE" });
export const setHidden = (id: string, hidden: boolean) =>
  apiFetch<void>(`/workspaces/${id}/membership`, json("PATCH", { hidden }));
export const getHistory = (id: string, before: number | null, limit = 30) =>
  apiFetch<HistoryPage>(`/workspaces/${id}/history?limit=${limit}${before ? `&before=${before}` : ""}`);
