"use client";

import { Plus } from "lucide-react";
import Link from "next/link";

import { CupDrawing } from "@/components/art/drawings";
import { EmptyState } from "@/components/art/empty-state";
import { Section } from "@/components/chores/sections";
import { LoadError, LoadingRows } from "@/components/layout/states";
import { buttonVariants } from "@/components/ui/button";
import { groupRequests } from "@/lib/requests";
import { cn } from "@/lib/utils";

import { useRequests } from "./queries";
import { RequestCard } from "./request-card";

const SECTIONS = [
  ["askedOfMe", "Asked of you"],
  ["helping", "You're helping"],
  ["needSomeone", "Need a hand"],
  ["mine", "You asked"],
  ["takenByOthers", "Already taken"],
  ["closed", "Closed in the last 2 weeks"],
] as const;

export function RequestsScreen({ flatId, myId }: { flatId: string; myId: string }) {
  const { data, error, refetch } = useRequests(flatId);
  if (error && !data) return <LoadError error={error} onRetry={() => refetch()} />;
  if (!data) return <LoadingRows />;

  const askLink = (
    <Link href={`/w/${flatId}/requests/new`} className={cn(buttonVariants({ size: "lg" }))}>
      <Plus aria-hidden /> Ask for a favor
    </Link>
  );
  const groups = groupRequests(data.requests, myId);
  const nothingOpen = data.requests.length === groups.closed.length;

  return (
    <div className="space-y-6">
      {nothingOpen ? (
        <EmptyState art={<CupDrawing />} title="Nobody needs anything right now" action={askLink}>
          Need milk, a spare key or someone home for a delivery? Ask your flatmates.
        </EmptyState>
      ) : (
        askLink
      )}
      {SECTIONS.map(
        ([key, title]) =>
          groups[key].length > 0 && (
            <Section key={key} title={title}>
              {groups[key].map((request) => (
                <RequestCard key={request.id} flatId={flatId} request={request} today={data.today} myId={myId} />
              ))}
            </Section>
          ),
      )}
    </div>
  );
}
