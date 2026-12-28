import { coverAsks, groupTurns, type ChoreBoard, type OverdueGroup, type PersonRef, type Turn } from "./chores";

/** Sorts a flat's chores for the Home page. Each open turn appears in one section only. */
export function dashboardOf(board: ChoreBoard, myId: string) {
  const all = groupTurns(board);
  const mine = groupTurns(board, myId);
  // Turns the reader is being asked about have their own section.
  const free = groupTurns({ ...board, turns: board.turns.filter((t) => t.suggested?.user_id !== myId) }, null);
  const isMine = (turn: Turn) => turn.assignee?.user_id === myId;
  const involvesMe = (group: OverdueGroup) => [group.latest, ...group.older].some(isMine);

  const owned = all.overdue.filter((g) => g.latest.assignee);
  const open = [...all.doing, ...all.dueToday];

  return {
    myTurns: [...mine.doing, ...mine.dueToday],
    /** What to look forward to when there's nothing today. */
    myNext: [...mine.upcoming].sort((a, b) => a.due_date.localeCompare(b.due_date)).at(0),
    overdue: [...owned.filter(involvesMe), ...owned.filter((g) => !involvesMe(g))],
    coverAsks: coverAsks(board, myId),
    upForGrabs: [
      ...all.overdue.filter((g) => !g.latest.assignee && g.latest.suggested?.user_id !== myId).map((g) => g.latest),
      ...free.dueToday,
      ...[...free.upcoming].sort((a, b) => a.due_date.localeCompare(b.due_date)),
    ],
    flatmatesTurns: open.filter((t) => t.assignee && !isMine(t)),
    progress: progressToday(board),
    doneBy: doneByPerson(all.finished),
  };
}

/** Of the chores due today, how many are done. Skipped ones don't count either way. */
function progressToday({ today, turns }: ChoreBoard) {
  const due = turns.filter((t) => t.due_date === today && t.status !== "skipped");
  return { done: due.filter((t) => t.status === "done").length, total: due.length };
}

/** Everything finished today, whenever it was due, under whoever did it. */
function doneByPerson(finished: Turn[]) {
  const people = new Map<string, { person: PersonRef; turns: Turn[] }>();
  for (const turn of finished) {
    if (turn.status !== "done" || !turn.closed_by) continue;
    const entry = people.get(turn.closed_by.user_id) ?? { person: turn.closed_by, turns: [] };
    entry.turns.push(turn);
    people.set(turn.closed_by.user_id, entry);
  }
  return [...people.values()];
}
