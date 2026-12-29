"use client";

import { Hand, UserPlus } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { useMe } from "@/components/auth/use-me";
import { WhoIsAround } from "@/components/availability/who-is-around";
import { Dashboard } from "@/components/dashboard/dashboard";
import { LoadingRows } from "@/components/layout/states";
import { QuickAdd } from "@/components/quick-add/quick-add";
import { RequestsForMe } from "@/components/requests/requests-for-me";
import { TelegramPrompt } from "@/components/telegram/telegram-prompt";
import { buttonVariants } from "@/components/ui/button";
import { HistoryList } from "@/components/workspaces/history-list";
import { PastFlats } from "@/components/workspaces/past-flats";
import { useWorkspace } from "@/components/workspaces/queries";
import { cn } from "@/lib/utils";
import { PROPERTY_TYPES } from "@/lib/workspaces";

export default function FlatHomePage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { me } = useMe();
  const { data: flat } = useWorkspace(workspaceId);

  return (
    <>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight break-words">
            Hi{me ? ` ${me.name}` : ""} <Hand aria-hidden className="wave inline size-6 align-[-0.15em]" />
          </h1>
          {flat && (
            <p className="text-sm text-muted-foreground">
              {PROPERTY_TYPES[flat.property_type]} in {flat.city}
            </p>
          )}
        </div>
        {/* Only admins can invite. The link is on the Flatmates screen. */}
        {flat?.role === "admin" && !me?.is_demo && (
          <Link
            href={`/w/${workspaceId}/flatmates`}
            className={cn(buttonVariants({ variant: "outline" }), "h-11 shrink-0 md:h-9")}
          >
            <UserPlus aria-hidden /> Invite flatmates
          </Link>
        )}
      </header>

      {me ? (
        <>
          <TelegramPrompt flatId={workspaceId} />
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
