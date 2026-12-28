import { apiFetch } from "@/lib/api";
import { describeEvent, joinWithAnd } from "@/lib/history";

export type AppNotification = {
  id: number;
  workspace_id: string;
  action: string;
  data: { actor_name: string; workspace_name: string } & { titles?: string[]; count?: number } & Record<string, unknown>;
  created_at: string;
  read_at: string | null;
};

export type NotificationPage = { items: AppNotification[]; next_cursor: number | null };
export type UnreadCount = { count: number };

export const listNotifications = (before: number | null) =>
  apiFetch<NotificationPage>(`/notifications${before ? `?before=${before}` : ""}`);
export const countUnread = () => apiFetch<UnreadCount>("/notifications/unread");
/** Marks everything up to this one, so any that arrive meanwhile stay new. */
export const markRead = (upTo: number) =>
  apiFetch<UnreadCount>("/notifications/read", { method: "POST", body: JSON.stringify({ up_to: upTo }) });

const times = (count = 1) => (count > 1 ? ` (${count} turns)` : "");

export function describeNotification({ action, data }: AppNotification) {
  const who = data.actor_name;
  const title = `“${data.title}”`;
  switch (action) {
    case "event.added":
    case "event.updated":
    case "event.cancelled":
      return describeEvent(action, data, who);
    case "request.created":
      return `${who} needs a hand: ${title}`;
    case "request.asked_you":
      return `${who} asked you: ${title}`;
    case "request.accepted":
      return `${who} will help with ${title}`;
    case "request.declined":
      return `${who} can't do ${title}. Everyone can offer now.`;
    case "request.released":
      return `${who} can't do ${title} after all. Everyone can offer now.`;
    case "request.needs_someone":
      return `${data.member_name} still needs a hand: ${title}`;
    case "request.done":
      return `${who} did ${title}`;
    case "request.confirmed":
      return `${who} marked ${title} as done. Thanks for helping!`;
    case "request.cancelled":
      return `${who} no longer needs ${title}`;
    case "request.reopened":
      return `${who} reopened ${title}`;
    case "request.closed_on_leaving":
      return `${data.member_name} left the flat, so ${title} is no longer needed`;
    case "request.reopened_on_leaving":
      return `${data.member_name} left the flat, so ${title} needs someone else`;
    case "chore.given":
      return `${who} gave you the chore ${data.title}`;
    case "chore.cover_asked":
      return `${who} will be away. Can you cover ${joinWithAnd(data.titles ?? [])}${times(data.count)}?`;
    case "chore.covered":
      return `${data.member_name} will cover ${data.title} for you${times(data.count)}`;
    case "chore.nobody_to_cover":
      return `Nobody is free to cover ${joinWithAnd(data.titles ?? [])} while ${who} is away${times(data.count)}`;
    case "member.removed":
      return `${who} removed you from ${data.workspace_name}`;
    default:
      return `Something changed in ${data.workspace_name}`;
  }
}

/** Where tapping it goes. */
export function notificationHref({ action, data, workspace_id }: AppNotification) {
  if (action === "member.removed") return `/past/${workspace_id}`;
  if (action.startsWith("request.")) return `/w/${workspace_id}/requests`;
  if (data.event_id) return `/w/${workspace_id}/calendar/${data.event_id}`;
  if (data.chore_id) return `/w/${workspace_id}/chores/${data.chore_id}`;
  return `/w/${workspace_id}`;
}
