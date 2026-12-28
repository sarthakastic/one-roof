"use client";

import { useParams } from "next/navigation";

import { ChoreDetails } from "@/components/chores/chore-details";

export default function ChorePage() {
  const { workspaceId, choreId } = useParams<{ workspaceId: string; choreId: string }>();
  return <ChoreDetails flatId={workspaceId} choreId={choreId} />;
}
