import { describeDates, formatClock, formatDay } from "@/lib/chores";
import { PROPERTY_TYPES, type HistoryItem, type PropertyType } from "@/lib/workspaces";

type Changes = Record<string, { from?: string | number; to?: string | number }>;

function describeChore(item: HistoryItem, who: string, target: string, myId: string) {
  const { title, member_id, old_title } = item.data;
  switch (item.action) {
    case "chore.created":
      return `${who} added the chore ${title}`;
    case "chore.updated": {
      const changes = item.data.changes as string[];
      const parts = changes.filter((c) => c !== "title");
      const renamed = changes.includes("title") ? [`renamed the chore ${old_title} to ${title}`] : [];
      const changed = parts.length ? [`changed the ${joinWithAnd(parts)}${renamed.length ? "" : ` for ${title}`}`] : [];
      return `${who} ${joinWithAnd([...renamed, ...changed])}`;
    }
    case "chore.archived":
      return `${who} archived the chore ${title}`;
    case "chore.done":
      return `${who} did ${title}${member_id ? ` for ${target}` : ""}`;
    case "chore.skipped":
      return `${who} skipped ${title}${member_id ? ` for ${target}` : ""}`;
    case "chore.started":
      return member_id ? `${who} said ${target} started ${title}` : `${who} started ${title}`;
    case "chore.pulled_forward":
      return `${who} moved ${title} to To do early`;
    case "chore.put_back":
      return `${who} put ${title} back`;
    case "chore.reopened":
      return `${who} marked ${title} as not ${item.data.was === "skipped" ? "skipped" : "done"}`;
    case "chore.reassigned":
      if (!member_id) return `${who} left ${title} for anyone to do`;
      return member_id === item.actor_id ? `${who} took over ${title}` : `${who} gave ${title} to ${target}`;
    case "chore.covered":
    case "chore.cover_declined": {
      const count = Number(item.data.count);
      const turns = count > 1 ? ` (${count} turns)` : "";
      const verb = item.action === "chore.covered" ? "offered to" : "can't";
      return `${who} ${verb} cover ${title}${member_id ? ` for ${target}` : ""}${turns}`;
    }
    case "chore.handed_over": {
      const whose = member_id === myId ? "Your" : `${item.data.member_name}'s`;
      return `${whose} chores were passed on: ${joinWithAnd(item.data.titles as string[])}`;
    }
    default:
      return `${who} changed ${title}`;
  }
}

function describeRequest(item: HistoryItem, who: string, target: string, myId: string) {
  const { member_id } = item.data;
  const title = `“${item.data.title}”`;
  switch (item.action) {
    case "request.created":
      return `${who} asked ${member_id ? target : "for a favor"}: ${title}`;
    case "request.accepted":
      return `${who} offered to do ${title}`;
    case "request.declined":
      return `${who} couldn't do ${title}`;
    case "request.released":
      return `${who} couldn't do ${title} after all`;
    case "request.done":
      return member_id ? `${who} said ${target} did ${title}` : `${who} did ${title}`;
    case "request.cancelled":
      return `${who} no longer needed ${title}`;
    case "request.reopened":
      return `${who} reopened ${title}`;
    case "request.closed_out": {
      const whose = member_id === myId ? "your" : `${item.data.member_name}'s`;
      const list = (titles: unknown) => joinWithAnd((titles as string[]).map((t) => `“${t}”`));
      const parts = [
        (item.data.cancelled as string[]).length > 0 && `${whose} requests were closed: ${list(item.data.cancelled)}`,
        (item.data.reopened as string[]).length > 0 && `someone else is needed for ${list(item.data.reopened)}`,
      ].filter(Boolean);
      const sentence = parts.join(", and ");
      return sentence[0].toUpperCase() + sentence.slice(1);
    }
    default:
      return `${who} changed ${title}`;
  }
}

function describeAway(item: HistoryItem, who: string) {
  const dates = describeDates({ starts_on: String(item.data.starts_on), ends_on: String(item.data.ends_on) });
  if (item.action === "away.added") return `${who} will be away ${dates}`;
  if (item.action === "away.cancelled") return `${who} won't be away ${dates} after all`;
  return `${who} came back early (was away ${dates})`;
}

/** Also used for notifications, which say the same thing. */
export function describeEvent(action: string, data: Record<string, unknown>, who: string) {
  const title = `“${data.title}”`;
  const when = `${formatDay(String(data.date))}${data.time ? `, ${formatClock(String(data.time))}` : ""}`;
  if (action === "event.added") return `${who} added ${title} for ${when}`;
  if (action === "event.cancelled") return `${who} cancelled ${title} (${when})`;
  const changes = data.changes as string[];
  const renamed = changes.includes("title");
  const it = renamed ? "it" : title;
  return `${who} ${joinWithAnd(
    [
      renamed && `renamed “${data.old_title}” to ${title}`,
      (changes.includes("date") || changes.includes("time")) && `moved ${it} to ${when}`,
      changes.includes("notes") && `changed the notes for ${it}`,
    ].filter((part) => part !== false),
  )}`;
}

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

export function joinWithAnd(parts: string[]) {
  return parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

/** One plain sentence per history entry, from the names saved at the time. */
export function describeActivity(item: HistoryItem, myId: string) {
  const who = item.actor_id === myId ? "You" : item.data.actor_name;
  const target = item.data.member_id === myId ? "you" : String(item.data.member_name);

  if (item.action.startsWith("chore.")) return describeChore(item, who, target, myId);
  if (item.action.startsWith("away.")) return describeAway(item, who);
  if (item.action.startsWith("event.")) return describeEvent(item.action, item.data, who);
  if (item.action.startsWith("request.")) return describeRequest(item, who, target, myId);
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
