"use client";

import { useParams } from "next/navigation";

import { AssistantScreen } from "@/components/assistant/assistant-screen";
import { useMe } from "@/components/auth/use-me";
import { LoadingRows } from "@/components/layout/states";

export default function AssistantPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { me } = useMe();
  if (!me) return <LoadingRows />;
  return <AssistantScreen flatId={workspaceId} me={{ user_id: me.id, name: me.name ?? "You" }} />;
}
