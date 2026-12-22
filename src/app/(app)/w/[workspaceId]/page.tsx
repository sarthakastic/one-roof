"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { useMe } from "@/components/auth/use-me";
import { HistoryList } from "@/components/workspaces/history-list";
import { MemberAvatar } from "@/components/workspaces/member-avatar";
import { PastFlats } from "@/components/workspaces/past-flats";
import { useMembers, useWorkspace } from "@/components/workspaces/queries";
import { PROPERTY_TYPES } from "@/lib/workspaces";

export default function FlatHomePage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { me } = useMe();
  const { data: flat } = useWorkspace(workspaceId);
  const { data: members } = useMembers(workspaceId);

  return (
    <>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight break-words">Hi{me ? ` ${me.name}` : ""} 👋</h1>
        {flat && (
          <p className="text-sm text-muted-foreground">
            {PROPERTY_TYPES[flat.property_type]} in {flat.city}
          </p>
        )}
      </header>

      {members && (
        <Link
          href={`/w/${workspaceId}/flatmates`}
          className="flex items-center gap-3 rounded-xl border p-4 hover:bg-muted"
        >
          <span aria-hidden className="flex -space-x-2">
            {members.slice(0, 4).map((m) => (
              <MemberAvatar key={m.user_id} name={m.name} className="ring-2 ring-background" />
            ))}
          </span>
          <span className="text-sm">
            {members.length === 1 ? "Just you so far" : `${members.length} people live here`}
          </span>
        </Link>
      )}

      <section aria-labelledby="recent" className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 id="recent" className="font-medium">
            Recent activity
          </h2>
          <Link href={`/w/${workspaceId}/history`} className="text-sm text-muted-foreground hover:underline">
            See all
          </Link>
        </div>
        <HistoryList workspaceId={workspaceId} limit={5} />
      </section>

      <PastFlats />
    </>
  );
}
