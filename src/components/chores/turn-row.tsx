"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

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
import { describeWho, dueLabel, isOpen, needsDoingToday, type PersonRef, type Turn, type TurnChange } from "@/lib/chores";
import { cn } from "@/lib/utils";

import { ChoreTitleIcon } from "./chore-title-icon";

/** Long enough to see the tick before a finished chore leaves its list. */
const TICK_MS = 450;

type Props = {
  turn: Turn;
  title: string;
  oneTime: boolean;
  href: string;
  today: string;
  myId: string;
  flatmates: PersonRef[];
  onChange: (change: TurnChange) => void;
};

export function TurnRow({ turn, title, oneTime, href, today, myId, flatmates, onChange }: Props) {
  const name = (person: PersonRef) => (person.user_id === myId ? "You" : person.name);
  const open = isOpen(turn);
  const [finishing, setFinishing] = useState(false);
  const checked = finishing || turn.status === "done";

  function toggle() {
    if (finishing) return;
    if (!open) return onChange({ status: "pending" });
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return onChange({ status: "done" });
    setFinishing(true);
    // Not cancelled when the row goes away: the chore was ticked, so it has to be saved.
    setTimeout(() => {
      setFinishing(false);
      onChange({ status: "done" });
    }, TICK_MS);
  }

  const doing = turn.status === "doing";
  const now = needsDoingToday(turn, today);
  const due = dueLabel(turn.due_date, today);
  const detail = open
    ? `${due} · ${describeWho(turn, myId)}${doing ? " · Started" : ""}`
    : `${turn.status === "done" ? "Done" : "Skipped"}${turn.closed_by ? ` by ${turn.closed_by.user_id === myId ? "you" : turn.closed_by.name}` : ""}`;

  return (
    <li
      className={cn(
        "flex items-center gap-1 py-1 pr-2 pl-1 first:rounded-t-xl last:rounded-b-xl",
        now && "bg-amber-50 shadow-[inset_4px_0_0_var(--color-amber-400)]",
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={`${title}, ${due}`}
        onClick={toggle}
        className="group flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span
          aria-hidden
          className="flex size-6 items-center justify-center rounded-full border-2 border-muted-foreground/50 text-primary-foreground transition-colors group-hover:border-primary group-aria-checked:border-primary group-aria-checked:bg-primary"
        >
          {checked && (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="size-4">
              <path d="m5 12.5 4.5 4.5L19 7.5" pathLength={1} className="tick" />
            </svg>
          )}
        </span>
      </button>
      <ChoreTitleIcon title={title} className={cn("mr-2", !open && "text-muted-foreground")} />
      <div className="min-w-0 flex-1 py-2">
        <Link
          href={href}
          className={cn("font-medium break-words hover:underline", !open && "font-normal text-muted-foreground line-through", finishing && "crossed-out")}
        >
          {title}
        </Link>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className={cn("text-sm text-muted-foreground", now && "font-medium text-amber-800")}>{detail}</p>
          {oneTime && <Badge variant="outline">One time</Badge>}
        </div>
      </div>
      {open ? (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-lg" aria-label={`More for ${title}, ${due}`} />}>
            <MoreHorizontal aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onClick={() => onChange({ status: doing ? "pending" : "doing" })}>
              {doing ? "Not started after all" : "Start"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onChange({ status: "skipped" })}>Skip this time</DropdownMenuItem>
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
              {turn.assignee && <DropdownMenuItem onClick={() => onChange({ assignee: null })}>Leave unassigned</DropdownMenuItem>}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Button variant="ghost" size="lg" aria-label={`Undo ${title}`} onClick={() => onChange({ status: "pending" })}>
          Undo
        </Button>
      )}
    </li>
  );
}
