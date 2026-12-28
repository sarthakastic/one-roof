"use client";

import { useParams } from "next/navigation";

import { useMe } from "@/components/auth/use-me";
import { AwayForm } from "@/components/availability/away-form";
import { LoadingRows } from "@/components/layout/states";

export default function AwayPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { me } = useMe();
  return me ? <AwayForm flatId={workspaceId} myId={me.id} /> : <LoadingRows />;
}
