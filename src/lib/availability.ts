import { apiFetch } from "@/lib/api";
import { dueLabel } from "@/lib/chores";
import { formatTime } from "@/lib/history";

export const STATUSES = { available: "Available", busy: "Busy", dnd: "Do not disturb" } as const;
export type PresenceStatus = keyof typeof STATUSES;

/** Both dates are days away, as YYYY-MM-DD. */
export type AwayPeriod = { id: string; starts_on: string; ends_on: string; note: string | null };

export type PersonAvailability = {
  user_id: string;
  name: string;
  /** Null when they haven't said, or it ran out. */
  status: PresenceStatus | null;
  message: string | null;
  until: string | null;
  /** Now and later, soonest first. */
  away: AwayPeriod[];
};

export type Availability = { today: string; people: PersonAvailability[] };
export type PresenceInput = Pick<PersonAvailability, "status" | "message" | "until">;
export type AwayInput = Omit<AwayPeriod, "id"> & { cover_chores: boolean };

const send = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export const getAvailability = (flatId: string) => apiFetch<Availability>(`/workspaces/${flatId}/availability`);
export const setPresence = (flatId: string, data: PresenceInput) =>
  apiFetch<Availability>(`/workspaces/${flatId}/availability/me`, send("PUT", data));
export const addAway = (flatId: string, data: AwayInput) =>
  apiFetch<Availability>(`/workspaces/${flatId}/availability/away`, send("POST", data));
/** Cancels a trip, or ends one that has started. */
export const endAway = (flatId: string, id: string) =>
  apiFetch<Availability>(`/workspaces/${flatId}/availability/away/${id}`, { method: "DELETE" });

export const awayNow = (person: PersonAvailability, today: string) => person.away.find((p) => p.starts_on <= today);

function describeUntil(until: string, now: Date) {
  const date = new Date(until);
  const time = formatTime(until);
  if (date.toDateString() === now.toDateString()) return `until ${time}`;
  return `until ${date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}, ${time}`;
}

/** What to show next to someone's name. Being away matters more than their status. */
export function describePerson(person: PersonAvailability, today: string, now = new Date()) {
  const trip = awayNow(person, today);
  if (trip) {
    const until = trip.ends_on === today ? "today" : `until ${lowerToday(dueLabel(trip.ends_on, today))}`;
    return { kind: "away" as const, label: `Away ${until}`, message: trip.note };
  }
  if (!person.status) return null;
  const until = person.until ? ` ${describeUntil(person.until, now)}` : "";
  return { kind: person.status, label: `${STATUSES[person.status]}${until}`, message: person.message };
}

const lowerToday = (label: string) => (label === "Tomorrow" ? "tomorrow" : label);
