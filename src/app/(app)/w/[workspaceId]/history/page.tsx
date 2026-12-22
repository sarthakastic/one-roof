"use client";

import { useParams } from "next/navigation";

import { HistoryList } from "@/components/workspaces/history-list";

export default function HistoryPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  return (
    <>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">History</h1>
        <p className="text-sm text-muted-foreground">Everything that has happened in this flat. It can&apos;t be edited.</p>
      </header>
      <HistoryList workspaceId={workspaceId} />
    </>
  );
}
