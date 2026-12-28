"use client";

import { useParams } from "next/navigation";

import { useMe } from "@/components/auth/use-me";
import { LoadingRows } from "@/components/layout/states";
import { RequestForm } from "@/components/requests/request-form";

export default function NewRequestPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { me } = useMe();
  return me ? <RequestForm flatId={workspaceId} myId={me.id} /> : <LoadingRows />;
}
