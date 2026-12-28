"use client";

import { useParams } from "next/navigation";

import { useMe } from "@/components/auth/use-me";
import { LoadingRows } from "@/components/layout/states";
import { RequestsScreen } from "@/components/requests/requests-screen";

export default function RequestsPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { me } = useMe();
  return (
    <>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Requests</h1>
        <p className="text-sm text-muted-foreground">Small favors between flatmates.</p>
      </header>
      {me ? <RequestsScreen flatId={workspaceId} myId={me.id} /> : <LoadingRows />}
    </>
  );
}
