"use client";

import { CupDrawing } from "@/components/art/drawings";
import { groupTurns, needsDoingToday, type Turn } from "@/lib/chores";

import type { ViewProps, Whose } from "./chores-screen";
import { OverdueRows, Section } from "./sections";
import { TurnRow } from "./turn-row";

const NOTHING_TODAY: Record<Whose, string> = {
  everyone: "Nothing left for today",
  mine: "Nothing for you today",
  unassigned: "Nothing unassigned today",
};

export function ListView({ flatId, board, me, whose, onlyFor, flatmates, onChange }: ViewProps) {
  const titles = new Map(board.chores.map((c) => [c.id, c.title]));
  const oneTime = new Set(board.chores.filter((c) => c.repeat === "once").map((c) => c.id));
  const { overdue, doing, dueToday, upcoming, finished } = groupTurns(board, onlyFor);
  const now = [...doing, ...dueToday];
  const leftToday = now.filter((t) => needsDoingToday(t, board.today)).length;

  const row = (turn: Turn) => (
    <TurnRow
      key={turn.id}
      turn={turn}
      title={titles.get(turn.chore_id) ?? "Chore"}
      oneTime={oneTime.has(turn.chore_id)}
      href={`/w/${flatId}/chores/${turn.chore_id}`}
      today={board.today}
      myId={me.user_id}
      flatmates={flatmates}
      onChange={(change) => onChange(turn, change)}
    />
  );

  return (
    <div className="space-y-6">
      {overdue.length > 0 && (
        <Section title="Overdue" urgent>
          {overdue.map((group) => (
            <OverdueRows key={group.latest.chore_id} group={group} title={titles.get(group.latest.chore_id)} row={row} />
          ))}
        </Section>
      )}
      <Section title="Today" count={leftToday}>
        {now.length > 0 ? (
          now.map(row)
        ) : (
          <li className="space-y-3 p-4 text-center text-sm text-muted-foreground">
            <CupDrawing className="text-foreground" />
            {NOTHING_TODAY[whose]}
          </li>
        )}
      </Section>
      {upcoming.length > 0 && <Section title="Coming up">{upcoming.map(row)}</Section>}
      {finished.length > 0 && <Section title="Finished today">{finished.map(row)}</Section>}
    </div>
  );
}
