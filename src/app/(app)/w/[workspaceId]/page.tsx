"use client";

import { Hand } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { useMe } from "@/components/auth/use-me";
import { WhoIsAround } from "@/components/availability/who-is-around";
import { Dashboard } from "@/components/dashboard/dashboard";
import { LoadingRows } from "@/components/layout/states";
import { QuickAdd } from "@/components/quick-add/quick-add";
import { RequestsForMe } from "@/components/requests/requests-for-me";
import { HistoryList } from "@/components/workspaces/history-list";
import { PastFlats } from "@/components/workspaces/past-flats";
import { useWorkspace } from "@/components/workspaces/queries";
import { PROPERTY_TYPES } from "@/lib/workspaces";

export default function FlatHomePage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { me } = useMe();
  const { data: flat } = useWorkspace(workspaceId);

  return (
    <>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight break-words">
          Hi{me ? ` ${me.name}` : ""} <Hand aria-hidden className="wave inline size-6 align-[-0.15em]" />
        </h1>
        {flat && (
          <p className="text-sm text-muted-foreground">
            {PROPERTY_TYPES[flat.property_type]} in {flat.city}
          </p>
        )}
      </header>

      {me ? (
        <>
          <WhoIsAround flatId={workspaceId} myId={me.id} />
          <QuickAdd flatId={workspaceId} />
          <RequestsForMe flatId={workspaceId} myId={me.id} />
          <Dashboard flatId={workspaceId} me={{ user_id: me.id, name: me.name ?? "You" }} />
        </>
      ) : (
        <LoadingRows />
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
