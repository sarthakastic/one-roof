"use client";

import { Button } from "@/components/ui/button";
import { MemberAvatar } from "@/components/workspaces/member-avatar";
import { dueLabel, formatClock } from "@/lib/chores";
import { actionsFor, type FavorRequest, type RequestAction } from "@/lib/requests";
import { cn } from "@/lib/utils";

import { useChangeRequest } from "./queries";

const LABELS: Record<RequestAction, string> = {
  accept: "I'll do it",
  decline: "I can't",
  release: "Can't do it after all",
  done: "Mark as done",
  cancel: "No longer needed",
  reopen: "Reopen",
};

type Props = { flatId: string; request: FavorRequest; today: string; myId: string };

/** One request, as a list item, with whatever the reader can do about it. */
export function RequestCard({ flatId, request, today, myId }: Props) {
  const change = useChangeRequest(flatId);
  const { title, notes, needed_by, needed_time, status, requester, asked, helper } = request;
  const isActive = status === "open" || status === "accepted";
  const isLate = isActive && needed_by !== null && needed_by < today;
  const name = (person: { user_id: string; name: string }, me = "you") => (person.user_id === myId ? me : person.name);

  const state =
    status === "cancelled"
      ? "No longer needed"
      : helper
        ? `${name(helper, "You")} ${status === "done" ? "did it" : helper.user_id === myId ? "are on it" : "is on it"}`
        : asked
          ? `Asked ${name(asked)}`
          : "Asked everyone";

  return (
    <li className="space-y-3 p-4">
      <div className="flex items-start gap-3">
        <MemberAvatar name={requester.name} />
        <div className="min-w-0 flex-1 space-y-1">
          <p className={cn("font-medium break-words", !isActive && "text-muted-foreground")}>{title}</p>
          {notes && isActive && <p className="text-sm break-words">{notes}</p>}
          <p className="text-sm text-muted-foreground">
            {name(requester, "You")} · {state}
            {isActive && needed_by && (
              <>
                {" · "}
                <span className={cn(isLate && "text-destructive", needed_by === today && "font-medium text-foreground")}>
                  {isLate ? "Was needed" : "Needed"} {inSentence(dueLabel(needed_by, today))}
                  {needed_time && `, ${formatClock(needed_time)}`}
                </span>
              </>
            )}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pl-11 empty:hidden">
        {actionsFor(request, myId).map((action, i) => (
          <Button
            key={action}
            variant={i > 0 ? "ghost" : action === "accept" || action === "done" ? "default" : "outline"}
            aria-label={`${LABELS[action]}: ${title}`}
            disabled={change.isPending}
            onClick={() => change.mutate({ id: request.id, action })}
            className="h-11 md:h-9"
          >
            {LABELS[action]}
          </Button>
        ))}
      </div>
    </li>
  );
}

/** "Today" becomes "today", while weekdays and dates get "by": "by Friday". */
const inSentence = (label: string) =>
  ["Today", "Tomorrow", "Yesterday"].includes(label) ? label.toLowerCase() : `by ${label}`;
