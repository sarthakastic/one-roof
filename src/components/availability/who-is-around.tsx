"use client";

import Link from "next/link";

import { MemberAvatar } from "@/components/workspaces/member-avatar";
import { describePerson } from "@/lib/availability";

import { PersonStatus } from "./person-status";
import { useAvailability } from "./queries";

/** On Home: who lives here, and anyone who is away or has set a status. */
export function WhoIsAround({ flatId, myId }: { flatId: string; myId: string }) {
  const { data } = useAvailability(flatId);
  if (!data) return null;
  const { people, today } = data;
  const withStatus = people.filter((p) => describePerson(p, today));

  return (
    <Link href={`/w/${flatId}/flatmates`} className="block space-y-3 rounded-xl border p-4 hover:bg-muted">
      <span className="flex items-center gap-3">
        <span aria-hidden className="flex -space-x-2">
          {people.slice(0, 4).map((p) => (
            <MemberAvatar key={p.user_id} name={p.name} className="ring-2 ring-background" />
          ))}
        </span>
        <span className="text-sm">{people.length === 1 ? "Just you so far" : `${people.length} people live here`}</span>
      </span>
      {withStatus.length > 0 && (
        <span className="block space-y-1.5">
          {withStatus.map((p) => (
            <PersonStatus key={p.user_id} person={p} today={today} named={p.user_id === myId ? "You" : p.name} />
          ))}
        </span>
      )}
    </Link>
  );
}
