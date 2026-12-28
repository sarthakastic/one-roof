"use client";

import { useDraggable } from "@dnd-kit/core";
import { Check, MoreHorizontal } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MemberAvatar } from "@/components/workspaces/member-avatar";
import { describeWho, dueLabel, moveTo, needsDoingToday, STAGES, type PersonRef, type Stage, type Turn, type TurnChange } from "@/lib/chores";
import { cn } from "@/lib/utils";

import { ChoreTitleIcon } from "./chore-title-icon";

type Props = {
  turn: Turn;
  stage: Stage;
  title: string;
  oneTime: boolean;
  href: string;
  today: string;
  /** How many turns of this chore are overdue, counting this one. */
  missed: number;
  myId: string;
  flatmates: PersonRef[];
  onMove: (stage: Stage) => void;
  onChange: (change: TurnChange) => void;
};

const NEXT: Record<Stage, { stage: Stage; label: string }> = {
  upcoming: { stage: "doing", label: "Start early" },
  todo: { stage: "doing", label: "Start" },
  doing: { stage: "done", label: "Mark done" },
  done: { stage: "todo", label: "Reopen" },
};

export function BoardCard({
  turn,
  stage,
  title,
  oneTime,
  href,
  today,
  missed,
  myId,
  flatmates,
  onMove,
  onChange,
}: Props) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: turn.id });
  const name = (person: PersonRef) => (person.user_id === myId ? "You" : person.name);
  const done = stage === "done";
  const person = done ? turn.closed_by : turn.assignee;
  const due = dueLabel(turn.due_date, today);
  const next = NEXT[stage];
  const targets = (Object.keys(STAGES) as Stage[]).filter((s) => moveTo(s, turn, today));

  return (
    <li
      ref={setNodeRef}
      {...listeners}
      className={cn(
        "cursor-grab touch-manipulation rounded-xl border bg-background p-3 select-none [-webkit-touch-callout:none]",
        needsDoingToday(turn, today) && "border-amber-300 bg-amber-50",
        isDragging && "opacity-40",
      )}
    >
      <div className="flex items-start gap-2">
        <ChoreTitleIcon title={title} className={cn("mt-0.5", done && "text-muted-foreground")} />
        <Link
          href={href}
          draggable={false}
          className={cn("min-w-0 font-medium break-words hover:underline", done && "text-muted-foreground line-through")}
        >
          {title}
        </Link>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        <span className="flex min-w-0 items-center gap-2">
          {person && <MemberAvatar name={person.name} className="size-6 text-[0.625rem]" />}
          <span className="min-w-0 break-words">{done && person ? name(person) : describeWho(turn, myId)}</span>
        </span>
        {/* The heading above gives the date, except that Overdue covers several. */}
        {!done && turn.due_date < today && <span>{due}</span>}
        {missed > 1 && <Badge variant="destructive">Missed {missed} times</Badge>}
        {oneTime && <Badge variant="outline">One time</Badge>}
      </div>
      <div className="mt-3 flex gap-2">
        <Button
          variant="outline"
          aria-label={`${next.label}: ${title}, ${due}`}
          onClick={() => onMove(next.stage)}
          className="h-11 min-w-0 flex-1 md:h-9"
        >
          {next.label}
        </Button>
        {stage === "todo" && (
          <Button
            variant="outline"
            aria-label={`Mark done: ${title}, ${due}`}
            onClick={() => onMove("done")}
            className="size-11 md:size-9"
          >
            <Check aria-hidden />
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" aria-label={`More for ${title}, ${due}`} className="size-11 md:size-9" />}
          >
            <MoreHorizontal aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Move to</DropdownMenuLabel>
              {targets.map((s) => (
                <DropdownMenuItem key={s} onClick={() => onMove(s)}>
                  {STAGES[s]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            {!done && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Give this turn to</DropdownMenuLabel>
                  {flatmates
                    .filter((p) => p.user_id !== turn.assignee?.user_id)
                    .map((p) => (
                      <DropdownMenuItem key={p.user_id} onClick={() => onChange({ assignee: p })}>
                        {name(p)}
                      </DropdownMenuItem>
                    ))}
                  {turn.assignee && (
                    <DropdownMenuItem onClick={() => onChange({ assignee: null })}>Leave unassigned</DropdownMenuItem>
                  )}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onChange({ status: "skipped" })}>Skip this time</DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}
