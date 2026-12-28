"use client";

import { useParams } from "next/navigation";

import { useMe } from "@/components/auth/use-me";
import { ChoresScreen } from "@/components/chores/chores-screen";
import { LoadingRows } from "@/components/layout/states";

export default function ChoresPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { me } = useMe();
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Chores</h1>
      {me ? <ChoresScreen flatId={workspaceId} me={{ user_id: me.id, name: me.name ?? "You" }} /> : <LoadingRows />}
    </>
  );
}
