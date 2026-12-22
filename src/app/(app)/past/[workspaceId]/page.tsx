"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";

import { PageShell } from "@/components/layout/page-shell";
import { LoadError, LoadingRows } from "@/components/layout/states";
import { HistoryList } from "@/components/workspaces/history-list";
import { leftLabel } from "@/components/workspaces/past-flats";
import { useHistory } from "@/components/workspaces/queries";

export default function PastFlatPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const router = useRouter();
  const { data, error, refetch } = useHistory(workspaceId);
  const flat = data?.pages[0];
  const livesHere = !!flat && !flat.left_at;

  useEffect(() => {
    if (livesHere) router.replace(`/w/${workspaceId}`);
  }, [livesHere, router, workspaceId]);

  if (error && !data) {
    return (
      <PageShell title="Past flat">
        <LoadError error={error} onRetry={() => refetch()} />
      </PageShell>
    );
  }
  if (!flat?.left_at || !flat.left_reason) {
    return (
      <PageShell title="Past flat">
        <LoadingRows />
      </PageShell>
    );
  }
  return (
    <PageShell
      title={flat.workspace_name}
      description={`${leftLabel({ left_at: flat.left_at, left_reason: flat.left_reason })}. This is a read-only history up to then.`}
    >
      <HistoryList workspaceId={workspaceId} />
    </PageShell>
  );
}
