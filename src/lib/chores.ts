import { apiFetch } from "@/lib/api";

export const FREQUENCIES = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" } as const;
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export type Repeat = "once" | keyof typeof FREQUENCIES;
/** "todo" is a turn pulled forward before its due date. */
export type TurnStatus = "pending" | "todo" | "doing" | "done" | "skipped";
export type PersonRef = { user_id: string; name: string };

export type ChoreInput = {
  title: string;
  notes: string | null;
  repeat: Repeat;
  interval: number;
  /** Weekly chores only. Monday is 0. */
  weekdays: number[];
  /** YYYY-MM-DD, like every date here. */
  start_date: string;
  /** User ids in rotation order. Empty means anyone. */
  people: string[];
};

export type Chore = Omit<ChoreInput, "people"> & { id: string; people: PersonRef[]; can_edit: boolean };

export type Turn = {
  id: string;
  chore_id: string;
  due_date: string;
  status: TurnStatus;
  assignee: PersonRef | null;
  /** Whose turn it would be if they weren't away, and who has been asked to cover. */
  covering_for: PersonRef | null;
  suggested: PersonRef | null;
  closed_by: PersonRef | null;
  closed_at: string | null;
};

export type ChoreBoard = {
  /** Today in the flat's timezone, which may differ from the phone's. */
  today: string;
  chores: Chore[];
  turns: Turn[];
};

/** Give a status, a person, or both to put a turn back exactly as it was. */
export type TurnChange = { status?: TurnStatus; assignee?: PersonRef | null };

const send = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export const getChoreBoard = (flatId: string) => apiFetch<ChoreBoard>(`/workspaces/${flatId}/chores`);
export const createChore = (flatId: string, data: ChoreInput) =>
  apiFetch<Chore>(`/workspaces/${flatId}/chores`, send("POST", data));
export const updateChore = (flatId: string, choreId: string, data: ChoreInput) =>
  apiFetch<Chore>(`/workspaces/${flatId}/chores/${choreId}`, send("PUT", data));
export const archiveChore = (flatId: string, choreId: string) =>
  apiFetch<void>(`/workspaces/${flatId}/chores/${choreId}`, { method: "DELETE" });
export const updateTurn = (flatId: string, turnId: string, { status, assignee }: TurnChange) =>
  apiFetch<Turn>(
    `/workspaces/${flatId}/chore-turns/${turnId}`,
    send("PATCH", { status, assignee_id: assignee === undefined ? undefined : (assignee?.user_id ?? null) }),
  );

/** Says yes or no to covering turns of someone who is away. */
export const answerCover = (flatId: string, turnIds: string[], accept: boolean) =>
  apiFetch<void>(`/workspaces/${flatId}/chore-cover`, send("POST", { turn_ids: turnIds, accept }));

// --- Dates ---
// Plain dates are handled in UTC so the phone's timezone can't shift them by a day.

export const parseDate = (date: string) => new Date(`${date}T00:00:00Z`);
export const showDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  parseDate(date).toLocaleDateString("en-IN", { timeZone: "UTC", ...options });

export const daysBetween = (from: string, to: string) => (parseDate(to).getTime() - parseDate(from).getTime()) / 86_400_000;
/** "20:00" at the flat becomes "8:00 pm". */
export const formatClock = (time: string) =>
  new Date(`1970-01-01T${time}Z`).toLocaleTimeString("en-IN", { timeZone: "UTC", hour: "numeric", minute: "2-digit" });
/** "3 Jan" */
export const formatDay = (date: string) => showDate(date, { day: "numeric", month: "short" });
/** "3 Jan", "3 – 8 Jan" or "30 Dec – 2 Jan" */
export function describeDates({ starts_on, ends_on }: { starts_on: string; ends_on: string }) {
  if (starts_on === ends_on) return formatDay(starts_on);
  const sameMonth = starts_on.slice(0, 7) === ends_on.slice(0, 7);
  return `${sameMonth ? Number(starts_on.slice(8)) : formatDay(starts_on)} – ${formatDay(ends_on)}`;
}

/** Monday is 0. */
export const weekdayOf = (date: string) => (parseDate(date).getUTCDay() + 6) % 7;

export function dueLabel(date: string, today: string) {
  const days = daysBetween(today, date);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  if (days > 1 && days < 7) return showDate(date, { weekday: "long" });
  const sameYear = date.slice(0, 4) === today.slice(0, 4);
  return showDate(date, { weekday: "short", day: "numeric", month: "short", year: sameYear ? undefined : "numeric" });
}

function ordinal(day: number) {
  const suffix = day % 100 >= 11 && day % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][day % 10] ?? "th");
  return `${day}${suffix}`;
}

export function describeRepeat({ repeat, interval, weekdays, start_date }: Omit<ChoreInput, "title" | "notes" | "people">) {
  const every = (unit: string) => (interval === 1 ? `Every ${unit}` : `Every ${interval} ${unit}s`);
  switch (repeat) {
    case "once":
      return `One time, on ${showDate(start_date, { day: "numeric", month: "long" })}`;
    case "daily":
      return every("day");
    case "weekly":
      if (interval === 1 && weekdays.length === 7) return "Every day";
      return `${every("week")} on ${weekdays.map((d) => WEEKDAYS[d]).join(", ")}`;
    case "monthly": {
      const day = parseDate(start_date).getUTCDate();
      return `${every("month")} on the ${ordinal(day)}${day > 28 ? ", or the last day" : ""}`;
    }
  }
}

export function describePeople(names: string[]) {
  if (names.length === 0) return "Unassigned";
  if (names.length === 1) return names[0];
  return `${names.join(" → ")}, then back to ${names[0]}`;
}

// --- Moving turns ---

export const STAGES = { upcoming: "Upcoming", todo: "To do", doing: "Doing", done: "Done" } as const;
export type Stage = keyof typeof STAGES;

export const isOpen = (turn: Turn) => turn.status !== "done" && turn.status !== "skipped";

/** Still has to be done today, so it's worth making it stand out. */
export const needsDoingToday = (turn: Turn, today: string) => isOpen(turn) && turn.due_date === today;

export function stageOf(turn: Turn, today: string): Stage {
  if (!isOpen(turn)) return "done";
  if (turn.status === "doing") return "doing";
  return turn.status === "pending" && turn.due_date > today ? "upcoming" : "todo";
}

/** The change that moves a turn to a stage, or null if it can't go there. */
export function moveTo(stage: Stage, turn: Turn, today: string): TurnChange | null {
  if (stage === stageOf(turn, today)) return null;
  const later = turn.due_date > today;
  switch (stage) {
    case "upcoming":
      // The due date decides this one, so today's chores can't be put off by dragging.
      return later ? { status: "pending" } : null;
    case "todo":
      return { status: later ? "todo" : "pending" };
    default:
      return { status: stage };
  }
}

/** Reverses a move, unless that would take credit for someone else's work. */
export function undoOf(turn: Turn, myId: string): TurnChange | null {
  if (isOpen(turn)) return { status: turn.status, assignee: turn.assignee };
  return turn.closed_by?.user_id === myId ? { status: turn.status } : null;
}

/** What a turn will look like once the server accepts the change. */
export function applyChange(turn: Turn, { status, assignee }: TurnChange, me: PersonRef): Turn {
  if (status === undefined) {
    return assign({ ...turn, status: turn.status === "doing" ? "pending" : turn.status }, assignee ?? null);
  }
  if (status === "done" || status === "skipped") {
    return { ...turn, status, closed_by: me, closed_at: new Date().toISOString() };
  }
  const next = assignee !== undefined ? assignee : status === "doing" ? me : turn.assignee;
  return assign({ ...turn, status, closed_by: null, closed_at: null }, next);
}

/** Once someone has a turn, nobody is being asked to cover it. */
function assign(turn: Turn, assignee: PersonRef | null): Turn {
  if (!assignee) return { ...turn, assignee };
  const ownTurn = assignee.user_id === turn.covering_for?.user_id;
  return { ...turn, assignee, suggested: null, covering_for: ownTurn ? null : turn.covering_for };
}

/** Who a turn belongs to, in words: "You, covering for Asha" or "Asha is away, asked Rahul". */
export function describeWho({ assignee, covering_for, suggested }: Turn, myId: string) {
  const name = (person: PersonRef, me: string) => (person.user_id === myId ? me : person.name);
  if (assignee) return `${name(assignee, "You")}${covering_for ? `, covering for ${name(covering_for, "you")}` : ""}`;
  if (!covering_for) return "Unassigned";
  const away = covering_for.user_id === myId ? "You're away" : `${covering_for.name} is away`;
  return suggested ? `${away}, asked ${name(suggested, "you")}` : away;
}

export type CoverGroup = { choreId: string; awayPerson: PersonRef | null; turns: Turn[] };

/** Turns the reader has been asked to cover, one group per chore and person. */
export function coverAsks({ turns }: ChoreBoard, myId: string): CoverGroup[] {
  const groups = new Map<string, CoverGroup>();
  for (const turn of turns) {
    if (!isOpen(turn) || turn.assignee || turn.suggested?.user_id !== myId) continue;
    const key = `${turn.chore_id} ${turn.covering_for?.user_id}`;
    const group = groups.get(key) ?? { choreId: turn.chore_id, awayPerson: turn.covering_for, turns: [] };
    group.turns.push(turn);
    groups.set(key, group);
  }
  return [...groups.values()];
}

// --- Sections ---

export type OverdueGroup = { latest: Turn; older: Turn[] };

/** Sorts turns into the groups people see: everyone's, one person's, or (null) those nobody has taken. */
export function groupTurns({ today, turns }: ChoreBoard, onlyFor?: string | null) {
  const matches = (turn: Turn) => {
    if (onlyFor === undefined) return true;
    if (onlyFor === null) return isOpen(turn) && !turn.assignee;
    return (turn.status === "done" ? turn.closed_by : turn.assignee)?.user_id === onlyFor;
  };

  // Chores whose next turn was moved ahead. Showing the one after it in Upcoming would look like
  // the card had been copied. Checked across everyone's turns, whatever the filter.
  const movedAhead = new Set(
    turns.filter((t) => t.due_date > today && t.status !== "pending" && t.status !== "skipped").map((t) => t.chore_id),
  );
  const overdue = new Map<string, Turn[]>();
  const upcoming = new Map<string, Turn>();
  const doing: Turn[] = [];
  const dueToday: Turn[] = [];
  const finished: Turn[] = [];

  for (const turn of turns) {
    if (!matches(turn)) continue;
    if (!isOpen(turn)) finished.push(turn);
    else if (turn.status === "doing") doing.push(turn);
    else if (turn.due_date === today || (turn.status === "todo" && turn.due_date > today)) dueToday.push(turn);
    else if (turn.due_date < today) overdue.set(turn.chore_id, [turn, ...(overdue.get(turn.chore_id) ?? [])]);
    // Only the next one per chore; a daily chore would otherwise fill the screen.
    else if (!upcoming.has(turn.chore_id) && !movedAhead.has(turn.chore_id)) upcoming.set(turn.chore_id, turn);
  }
  return {
    overdue: [...overdue.values()].map(([latest, ...older]): OverdueGroup => ({ latest, older })),
    doing,
    dueToday,
    upcoming: [...upcoming.values()],
    finished,
  };
}

/** How many chores nobody has taken, counting repeated misses of a chore once. */
export function countUnassigned(board: ChoreBoard) {
  const { overdue, doing, dueToday, upcoming } = groupTurns(board, null);
  return overdue.length + doing.length + dueToday.length + upcoming.length;
}

export type DateGroup = { label: string; overdue: boolean; turns: Turn[] };

/** Splits a board column under date headings, earliest first, with everything late under one. */
export function groupByDate(turns: Turn[], today: string): DateGroup[] {
  const groups = new Map<string, DateGroup>();
  for (const turn of [...turns].sort((a, b) => a.due_date.localeCompare(b.due_date))) {
    const overdue = isOpen(turn) && turn.due_date < today;
    const label = overdue ? "Overdue" : isOpen(turn) ? dueLabel(turn.due_date, today) : "Finished today";
    const group = groups.get(label);
    if (group) group.turns.push(turn);
    else groups.set(label, { label, overdue, turns: [turn] });
  }
  return [...groups.values()];
}
