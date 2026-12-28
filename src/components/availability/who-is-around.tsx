"use client";

import Link from "next/link";

import { House } from "@/components/art/house";
import { useChoreBoard } from "@/components/chores/queries";
import { initials } from "@/components/workspaces/member-avatar";
import { awayNow, describePerson } from "@/lib/availability";
import { dashboardOf } from "@/lib/dashboard";

import { PersonStatus } from "./person-status";
import { useAvailability } from "./queries";

const MAX_WINDOWS = 9;

/** On Home: the flat as a house, with a window per person that is dark while they're away. */
export function WhoIsAround({ flatId, myId }: { flatId: string; myId: string }) {
  const { data } = useAvailability(flatId);
  const { data: board } = useChoreBoard(flatId);
  if (!data) return null;
  const { people, today } = data;
  const withStatus = people.filter((p) => describePerson(p, today));
  const away = people.filter((p) => awayNow(p, today)).length;
  const progress = board && dashboardOf(board, myId).progress;
  const allDone = !!progress && progress.total > 0 && progress.done === progress.total;

  const summary =
    people.length === 1
      ? "Just you so far"
      : away === 0
        ? `${people.length} people live here`
        : `${people.length - away} of ${people.length} around`;

  return (
    <Link
      href={`/w/${flatId}/flatmates`}
      className="flex items-center gap-4 rounded-xl border p-4 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <House
        windows={people.slice(0, MAX_WINDOWS).map((p) => ({ key: p.user_id, label: initials(p.name), lit: !awayNow(p, today) }))}
        smoke={allDone}
        className="w-32 shrink-0 sm:w-40"
      />
      <span className="min-w-0 flex-1 space-y-2">
        <span className="block font-medium">{summary}</span>
        {allDone && <span className="block text-sm text-muted-foreground">Today&apos;s chores are all done.</span>}
        {withStatus.length > 0 && (
          <span className="block space-y-1.5">
            {withStatus.map((p) => (
              <PersonStatus key={p.user_id} person={p} today={today} named={p.user_id === myId ? "You" : p.name} />
            ))}
          </span>
        )}
      </span>
    </Link>
  );
}
