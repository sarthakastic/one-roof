"use client";

import Link from "next/link";

import { Section } from "@/components/chores/sections";
import { groupRequests } from "@/lib/requests";

import { useRequests } from "./queries";
import { RequestCard } from "./request-card";

const MAX_SHOWN = 3;

/** On Home: favors waiting for the reader. Shows nothing when there are none. */
export function RequestsForMe({ flatId, myId }: { flatId: string; myId: string }) {
  const { data } = useRequests(flatId);
  if (!data) return null;
  const { askedOfMe, helping, needSomeone } = groupRequests(data.requests, myId);
  const waiting = [...askedOfMe, ...helping, ...needSomeone];
  if (waiting.length === 0) return null;

  return (
    <Section title="Favors">
      {waiting.slice(0, MAX_SHOWN).map((request) => (
        <RequestCard key={request.id} flatId={flatId} request={request} today={data.today} myId={myId} />
      ))}
      {waiting.length > MAX_SHOWN && (
        <li>
          <Link href={`/w/${flatId}/requests`} className="block px-4 py-3 text-sm text-muted-foreground hover:underline">
            {waiting.length - MAX_SHOWN} more in Requests
          </Link>
        </li>
      )}
    </Section>
  );
}
