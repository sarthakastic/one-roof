import { PROPERTY_TYPES, type HistoryItem, type PropertyType } from "@/lib/workspaces";

type Changes = Record<string, { from?: string | number; to?: string | number }>;

const typeLabel = (value: unknown) => PROPERTY_TYPES[value as PropertyType] ?? String(value);

function describeChange(field: string, { to }: Changes[string]) {
  switch (field) {
    case "name":
      return `renamed the flat to ${to}`;
    case "city":
      return `changed the city to ${to}`;
    case "property_type":
      return `changed the type to ${typeLabel(to)}`;
    case "resident_count":
      return `changed the number of residents to ${to}`;
    default:
      return `updated the ${field.replaceAll("_", " ")}`;
  }
}

function joinWithAnd(parts: string[]) {
  return parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

/** One plain sentence per history entry, from the names saved at the time. */
export function describeActivity(item: HistoryItem, myId: string) {
  const who = item.actor_id === myId ? "You" : item.data.actor_name;
  const target = item.data.member_id === myId ? "you" : String(item.data.member_name);

  switch (item.action) {
    case "workspace.created":
      return `${who} created ${item.data.workspace_name}`;
    case "workspace.updated":
      return `${who} ${joinWithAnd(
        Object.entries(item.data.changes as Changes).map(([field, change]) => describeChange(field, change)),
      )}`;
    case "workspace.archived":
      return "The flat was archived because everyone had left";
    case "invite.created":
      return `${who} created an invite link`;
    case "invite.cancelled":
      return `${who} cancelled the invite link`;
    case "member.joined":
      return `${who} joined the flat`;
    case "member.left":
      return `${who} left the flat`;
    case "member.removed":
      return `${who} removed ${target} from the flat`;
    case "member.role_changed": {
      const self = item.data.member_id === item.actor_id;
      if (item.data.role === "admin") return `${who} made ${target} an admin`;
      return self ? `${who} stepped down as admin` : `${who} made ${target} a regular member`;
    }
    default:
      return `${who} made a change`;
  }
}

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function dayLabel(iso: string, now = new Date()) {
  const date = new Date(iso);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, now)) return "Today";
  if (sameDay(date, yesterday)) return "Yesterday";
  return formatDate(iso);
}

export function groupByDay(items: HistoryItem[], now = new Date()) {
  const groups: { label: string; items: HistoryItem[] }[] = [];
  for (const item of items) {
    const label = dayLabel(item.created_at, now);
    const last = groups.at(-1);
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}
