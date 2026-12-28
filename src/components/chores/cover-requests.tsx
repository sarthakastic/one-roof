"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { dueLabel, type CoverGroup } from "@/lib/chores";

import { useAnswerCover } from "./queries";
import { Section } from "./sections";

const MAX_DATES = 5;

/** Chores the reader has been asked to take over while a flatmate is away. */
export function CoverRequests({ flatId, groups, today, titleOf }: {
  flatId: string;
  groups: CoverGroup[];
  today: string;
  titleOf: (choreId: string) => string;
}) {
  if (groups.length === 0) return null;
  return (
    <Section title="Can you cover?">
      {groups.map((group) => (
        <CoverRow
          key={`${group.choreId}-${group.awayPerson?.user_id}`}
          flatId={flatId}
          group={group}
          today={today}
          title={titleOf(group.choreId)}
        />
      ))}
    </Section>
  );
}

function CoverRow({ flatId, group, today, title }: { flatId: string; group: CoverGroup; today: string; title: string }) {
  const answer = useAnswerCover(flatId);
  const [showAll, setShowAll] = useState(false);
  const { turns, awayPerson } = group;
  const shown = showAll ? turns : turns.slice(0, MAX_DATES);
  const yes = turns.length === 1 ? "I'll cover" : `I'll cover all ${turns.length}`;
  const reply = (accept: boolean) => answer.mutate({ turnIds: turns.map((t) => t.id), accept, title });

  return (
    <li className="space-y-3 p-4">
      <div className="space-y-1">
        <p className="font-medium break-words">{title}</p>
        <p className="text-sm text-muted-foreground">
          {awayPerson ? `${awayPerson.name} is away · ` : ""}
          {shown.map((t) => dueLabel(t.due_date, today)).join("; ")}
          {turns.length > shown.length && (
            <>
              {" "}
              <button type="button" onClick={() => setShowAll(true)} className="underline">
                and {turns.length - shown.length} more
              </button>
            </>
          )}
        </p>
      </div>
      <div className="flex gap-2">
        <Button aria-label={`${yes}: ${title}`} disabled={answer.isPending} onClick={() => reply(true)} className="h-11 md:h-9">
          {yes}
        </Button>
        <Button
          variant="ghost"
          aria-label={`I can't: ${title}`}
          disabled={answer.isPending}
          onClick={() => reply(false)}
          className="h-11 md:h-9"
        >
          I can&apos;t
        </Button>
      </div>
    </li>
  );
}
