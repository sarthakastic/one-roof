import { apiFetch } from "@/lib/api";

export type Invite = { code: string; expires_at: string };

export type InvitePreview = {
  workspace_name: string;
  inviter_name: string;
  /** Set when you already live there. */
  workspace_id: string | null;
};

export const getInvite = (workspaceId: string) => apiFetch<Invite | null>(`/workspaces/${workspaceId}/invite`);
/** Returns the current link if there is one that still works. */
export const createInvite = (workspaceId: string) =>
  apiFetch<Invite>(`/workspaces/${workspaceId}/invite`, { method: "POST" });
export const cancelInvite = (workspaceId: string) =>
  apiFetch<void>(`/workspaces/${workspaceId}/invite`, { method: "DELETE" });
export const previewInvite = (code: string) => apiFetch<InvitePreview>(`/invites/${encodeURIComponent(code)}`);
export const joinInvite = (code: string) =>
  apiFetch<{ workspace_id: string }>(`/invites/${encodeURIComponent(code)}/join`, { method: "POST" });

export const inviteUrl = (code: string) => `${window.location.origin}/invite/${code}`;
export const whatsAppShareUrl = (flatName: string, url: string) =>
  `https://wa.me/?text=${encodeURIComponent(`Join ${flatName} on One Roof: ${url}`)}`;
