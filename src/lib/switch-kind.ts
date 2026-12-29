import type { DraftProposal } from "@/lib/assistant";
import { addDays } from "@/lib/calendar";
import { formatClock, weekdayOf } from "@/lib/chores";
import type { Draft, DraftKind } from "@/lib/quick-add";

/**
 * Turns a prepared chore, favor or event into one of the others, keeping what was filled in.
 * The same rules as app/modules/ai/switch.py on the server, which the Telegram bot uses.
 */

export type SwitchKind = Exclude<DraftKind, "away">;
export const SWITCH_KINDS: SwitchKind[] = ["chore", "favor", "event"];

const ONE_PERSON: Partial<Record<SwitchKind, string>> = {
  chore: "A one-time chore can only go to one person.",
  favor: "You can ask one person or everyone, so this asks everyone.",
};
// Chores have no time of their own, so theirs is at the end of the notes: "Bring a ladder · At 4:00 pm".
const NOTED_TIME = /(?:^|\s*·\s*)At (\d{1,2})(?::(\d{2}))?\s?(am|pm)$/i;

export function switchDraft(old: Draft, to: SwitchKind, myId: string, today: string): Draft {
  let { notes, time } = old;
  if (old.kind === "chore") [notes, time] = takeTime(notes);
  else if (to === "chore" && time) [notes, time] = [noteTime(notes, time), null];

  const others = old.people.filter((id) => id !== myId);
  const people = { chore: old.people, favor: others.length === 1 ? others : [], event: [] }[to];
  const aboutPeople = Object.values(ONE_PERSON);
  return {
    kind: to,
    title: old.title,
    notes,
    date: to === "event" || time || old.repeat === "weekly" ? firstDay(old, today) : old.date,
    end_date: null,
    time,
    repeat: "once",
    interval: 1,
    weekdays: [],
    people,
    // Chores and favors take one person, in their own words. Events take nobody.
    warnings: old.warnings.map((w) => (aboutPeople.includes(w) ? ONE_PERSON[to] : w)).filter((w) => w !== undefined),
    heard: old.heard,
  };
}

/** Always from what was first prepared, so going back and forth loses nothing. */
export function switchProposal(proposal: DraftProposal, to: SwitchKind, myId: string, today: string): DraftProposal {
  const original = proposal.original ?? proposal;
  if (original.draft.kind === to) return original;
  const draft = switchDraft(original.draft, to, myId, today);
  return { type: "draft", draft, people: original.people.filter((p) => draft.people.includes(p.user_id)), original };
}

function firstDay({ date, repeat, weekdays }: Draft, today: string) {
  let day = date ?? today;
  if (repeat === "weekly" && weekdays.length) while (!weekdays.includes(weekdayOf(day))) day = addDays(day, 1);
  return day;
}

function noteTime(notes: string | null, time: string) {
  const said = `At ${formatClock(time)}`;
  return notes ? `${notes.slice(0, 497 - said.length)} · ${said}` : said;
}

function takeTime(notes: string | null): [string | null, string | null] {
  const found = notes?.match(NOTED_TIME);
  if (!notes || !found) return [notes, null];
  const [hour, minute] = [Number(found[1]), Number(found[2] ?? 0)];
  if (hour < 1 || hour > 12 || minute > 59) return [notes, null];
  const hours = (hour % 12) + (found[3].toLowerCase() === "pm" ? 12 : 0);
  const time = [hours, minute].map((n) => String(n).padStart(2, "0")).join(":");
  return [notes.slice(0, found.index) || null, time];
}
