"use client";

import { Plus } from "lucide-react";
import Link from "next/link";

import { BroomDrawing, CupDrawing } from "@/components/art/drawings";
import { EmptyState } from "@/components/art/empty-state";
import { ChoreTitleIcon } from "@/components/chores/chore-title-icon";
import { CoverRequests } from "@/components/chores/cover-requests";
import { useChangeTurn, useChoreBoard } from "@/components/chores/queries";
import { OverdueRows, Section } from "@/components/chores/sections";
import { toastWithUndo } from "@/components/chores/toast-with-undo";
import { TurnRow } from "@/components/chores/turn-row";
import { LoadError, LoadingRows } from "@/components/layout/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { useMembers } from "@/components/workspaces/queries";
import { describeWho, dueLabel, needsDoingToday, type PersonRef, type Turn, type TurnChange } from "@/lib/chores";
import { dashboardOf } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

import { FlatToday } from "./flat-today";

const MAX_FREE = 5;

/** What needs attention in the flat right now. */
export function Dashboard({ flatId, me }: { flatId: string; me: PersonRef }) {
  const { data: board, error, refetch } = useChoreBoard(flatId);
  const { data: members } = useMembers(flatId);
  const changeTurn = useChangeTurn(flatId, me);

  if (error && !board) return <LoadError error={error} onRetry={() => refetch()} />;
  if (!board) return <LoadingRows />;

  if (board.chores.length === 0) {
    return (
      <EmptyState
        art={<BroomDrawing />}
        title="Set up your first chore"
        action={
          <Link href={`/w/${flatId}/chores/new`} className={cn(buttonVariants({ size: "lg" }))}>
            <Plus aria-hidden /> Add a chore
          </Link>
        }
      >
        Then you&apos;ll see here whose turn it is each day.
      </EmptyState>
    );
  }

  const { today } = board;
  const chores = new Map(board.chores.map((c) => [c.id, c]));
  const titleOf = (turn: Turn) => chores.get(turn.chore_id)?.title ?? "Chore";
  const hrefOf = (turn: Turn) => `/w/${flatId}/chores/${turn.chore_id}`;
  const { myTurns, myNext, overdue, upForGrabs, coverAsks, ...flat } = dashboardOf(board, me.user_id);

  const save = (turn: Turn, change: TurnChange) => changeTurn.mutate({ turn, change });
  function change(turn: Turn, next: TurnChange) {
    save(turn, next);
    // Finished, skipped and taken chores leave their section, so offer a way back.
    const message =
      next.status === "done"
        ? `${titleOf(turn)} done`
        : next.status === "skipped"
          ? `${titleOf(turn)} skipped`
          : next.assignee !== undefined &&
            `${titleOf(turn)} ${
              next.assignee ? `is ${next.assignee.user_id === me.user_id ? "yours" : `${next.assignee.name}'s`} now` : "is up for grabs"
            }`;
    if (message) toastWithUndo(message, { turn, change: next, me, onChange: save });
  }

  const row = (turn: Turn) => (
    <TurnRow
      key={turn.id}
      turn={turn}
      title={titleOf(turn)}
      oneTime={chores.get(turn.chore_id)?.repeat === "once"}
      href={hrefOf(turn)}
      today={today}
      myId={me.user_id}
      flatmates={(members ?? []).map(({ user_id, name }) => ({ user_id, name }))}
      onChange={(next) => change(turn, next)}
    />
  );

  return (
    <div className="space-y-6">
      <CoverRequests
        flatId={flatId}
        groups={coverAsks}
        today={today}
        titleOf={(id) => chores.get(id)?.title ?? "Chore"}
      />
      {overdue.length > 0 && (
        <Section title="Overdue" urgent>
          {overdue.map((group) => (
            <OverdueRows key={group.latest.chore_id} group={group} title={titleOf(group.latest)} row={row} />
          ))}
        </Section>
      )}

      <Section title="Your turn today" count={myTurns.filter((t) => needsDoingToday(t, today)).length}>
        {myTurns.length > 0 ? (
          myTurns.map(row)
        ) : (
          <li className="space-y-1 p-4 text-center text-sm">
            <CupDrawing className="mb-3" />
            <p>Nothing for you today</p>
            {myNext && (
              <p className="text-muted-foreground">
                Next up: {titleOf(myNext)}, {dueLabel(myNext.due_date, today).toLowerCase()}
              </p>
            )}
          </li>
        )}
      </Section>

      {upForGrabs.length > 0 && (
        <Section title="Up for grabs">
          {upForGrabs.slice(0, MAX_FREE).map((turn) => {
            const due = dueLabel(turn.due_date, today);
            const late = turn.due_date < today;
            return (
              <li key={turn.id} className="flex items-center gap-3 px-4 py-3">
                <ChoreTitleIcon title={titleOf(turn)} />
                <div className="min-w-0 flex-1">
                  <Link href={hrefOf(turn)} className="font-medium break-words hover:underline">
                    {titleOf(turn)}
                  </Link>
                  <p className={cn("text-sm text-muted-foreground", late && "text-destructive")}>
                    {late ? `Overdue · ${due}` : due}
                    {turn.covering_for && ` · ${describeWho(turn, me.user_id)}`}
                  </p>
                </div>
                <Button
                  variant="outline"
                  aria-label={`I'll do it: ${titleOf(turn)}, ${due}`}
                  onClick={() => change(turn, { assignee: me })}
                  className="h-11 md:h-9"
                >
                  I&apos;ll do it
                </Button>
              </li>
            );
          })}
          {upForGrabs.length > MAX_FREE && (
            <li>
              <Link href={`/w/${flatId}/chores`} className="block px-4 py-3 text-sm text-muted-foreground hover:underline">
                {upForGrabs.length - MAX_FREE} more in Chores
              </Link>
            </li>
          )}
        </Section>
      )}

      <FlatToday {...flat} myId={me.user_id} titleOf={titleOf} />
    </div>
  );
}
