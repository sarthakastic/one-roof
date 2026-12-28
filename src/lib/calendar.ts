import { apiFetch } from "@/lib/api";
import { formatClock, formatDay, parseDate, showDate, weekdayOf, type PersonRef, type TurnStatus } from "@/lib/chores";
import type { FavorRequest } from "@/lib/requests";

export type EventInput = {
  title: string;
  notes: string | null;
  /** YYYY-MM-DD, like every date here. */
  date: string;
  /** HH:MM at the flat. Null means all day. */
  time: string | null;
};

export type FlatEvent = EventInput & { id: string; created_by: PersonRef; cancelled: boolean; can_edit: boolean };

type CalendarTurn = {
  id: string;
  /** Null once the chore is archived, as it has no page any more. */
  chore_id: string | null;
  title: string;
  date: string;
  status: TurnStatus;
  person: PersonRef | null;
};
type CalendarFavor = Pick<FavorRequest, "id" | "title" | "status" | "requester" | "helper"> & {
  date: string;
  time: string | null;
};
type CalendarTrip = { id: string; person: PersonRef; starts_on: string; ends_on: string; note: string | null };

export type Calendar = {
  /** Today in the flat's timezone, which may differ from the phone's. */
  today: string;
  events: FlatEvent[];
  turns: CalendarTurn[];
  favors: CalendarFavor[];
  trips: CalendarTrip[];
};

const send = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export const getCalendar = (flatId: string, start: string, end: string) =>
  apiFetch<Calendar>(`/workspaces/${flatId}/calendar?start=${start}&end=${end}`);
export const getEvent = (flatId: string, id: string) => apiFetch<FlatEvent>(`/workspaces/${flatId}/events/${id}`);
export const createEvent = (flatId: string, data: EventInput) =>
  apiFetch<FlatEvent>(`/workspaces/${flatId}/events`, send("POST", data));
export const updateEvent = (flatId: string, id: string, data: EventInput) =>
  apiFetch<FlatEvent>(`/workspaces/${flatId}/events/${id}`, send("PUT", data));
export const cancelEvent = (flatId: string, id: string) =>
  apiFetch<void>(`/workspaces/${flatId}/events/${id}`, { method: "DELETE" });

// --- Days ---

export type CalendarView = "month" | "week";

/** The server plans chore turns this far ahead. */
export const CHORE_DAYS_AHEAD = 30;

const toISO = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(date: string, days: number) {
  const moved = parseDate(date);
  moved.setUTCDate(moved.getUTCDate() + days);
  return toISO(moved);
}

/** The same day in another month, or that month's last day. */
export function addMonths(date: string, months: number) {
  const day = parseDate(date);
  const lastOfMonth = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + months + 1, 0));
  lastOfMonth.setUTCDate(Math.min(day.getUTCDate(), lastOfMonth.getUTCDate()));
  return toISO(lastOfMonth);
}

export function isDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = parseDate(value);
  return !Number.isNaN(date.getTime()) && toISO(date) === value;
}

/** Whole weeks from Monday: the one around a date, or all that touch its month. */
export function weeksAround(date: string, view: CalendarView) {
  const first = view === "week" ? date : `${date.slice(0, 7)}-01`;
  const last = view === "week" ? date : addDays(addMonths(first, 1), -1);
  const weeks: string[][] = [];
  for (let monday = addDays(first, -weekdayOf(first)); monday <= last; monday = addDays(monday, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(monday, i)));
  }
  return weeks;
}

/** Where a key moves to from a date, following the usual calendar shortcuts. */
export function dateForKey(key: string, date: string): string | null {
  switch (key) {
    case "ArrowLeft":
      return addDays(date, -1);
    case "ArrowRight":
      return addDays(date, 1);
    case "ArrowUp":
      return addDays(date, -7);
    case "ArrowDown":
      return addDays(date, 7);
    case "Home":
      return addDays(date, -weekdayOf(date));
    case "End":
      return addDays(date, 6 - weekdayOf(date));
    case "PageUp":
      return addMonths(date, -1);
    case "PageDown":
      return addMonths(date, 1);
    default:
      return null;
  }
}

/** "Monday, 28 December 2026" */
export const fullDate = (date: string) =>
  `${showDate(date, { weekday: "long" })}, ${showDate(date, { day: "numeric", month: "long", year: "numeric" })}`;

// --- What's on each day ---

export const KINDS = { trip: "Trips", event: "Events", favor: "Favors", chore: "Chores" } as const;
export type Kind = keyof typeof KINDS;
export type Filters = { hidden: Kind[]; personId: string | null };

export type CalendarItem = {
  key: string;
  kind: Kind;
  title: string;
  detail: string;
  done: boolean;
  /** Null when there is no page to open. */
  href: string | null;
};

/** Everything to show, by date, in reading order. Flat events are for everyone, so a person filter keeps them. */
export function itemsByDate(calendar: Calendar, days: string[], { hidden, personId }: Filters, flatId: string, myId: string) {
  const base = `/w/${flatId}`;
  const name = (person: PersonRef) => (person.user_id === myId ? "You" : person.name);
  const has = (...people: (PersonRef | null)[]) => !personId || people.some((p) => p?.user_id === personId);
  const byDate = new Map<string, CalendarItem[]>(days.map((day) => [day, []]));
  const add = (date: string, item: CalendarItem) => {
    if (!hidden.includes(item.kind)) byDate.get(date)?.push(item);
  };

  for (const trip of calendar.trips.filter((t) => has(t.person))) {
    for (const day of days.filter((d) => d >= trip.starts_on && d <= trip.ends_on)) {
      const until = trip.ends_on === day ? "Last day" : `Until ${formatDay(trip.ends_on)}`;
      add(day, {
        key: `trip-${trip.id}`,
        kind: "trip",
        title: `${name(trip.person)} away`,
        detail: trip.note ? `${until} · ${trip.note}` : until,
        done: false,
        href: `${base}/flatmates`,
      });
    }
  }
  for (const event of calendar.events) {
    add(event.date, {
      key: `event-${event.id}`,
      kind: "event",
      title: event.title,
      detail: event.time ? formatClock(event.time) : "All day",
      done: false,
      href: `${base}/calendar/${event.id}`,
    });
  }
  for (const favor of calendar.favors.filter((f) => has(f.requester, f.helper))) {
    const helper = favor.helper ? `${name(favor.helper)} ${favor.status === "done" ? "helped" : "will help"}` : "Needs someone";
    add(favor.date, {
      key: `favor-${favor.id}`,
      kind: "favor",
      title: favor.title,
      detail: [
        favor.time && formatClock(favor.time),
        `For ${favor.requester.user_id === myId ? "you" : favor.requester.name}`,
        helper,
      ]
        .filter(Boolean)
        .join(" · "),
      done: favor.status === "done",
      href: `${base}/requests`,
    });
  }
  for (const turn of calendar.turns.filter((t) => has(t.person))) {
    const done = turn.status === "done";
    const who = turn.person ? name(turn.person) : "Unassigned";
    add(turn.date, {
      key: `chore-${turn.id}`,
      kind: "chore",
      title: turn.title,
      detail: done ? `Done by ${who === "You" ? "you" : who}` : `${who}${turn.date < calendar.today ? " · Not done" : ""}`,
      done,
      href: turn.chore_id && `${base}/chores/${turn.chore_id}`,
    });
  }
  return byDate;
}
