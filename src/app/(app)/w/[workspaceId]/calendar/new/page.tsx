"use client";

import { useParams } from "next/navigation";

import { NewEvent } from "@/components/calendar/new-event";

export default function NewEventPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  return <NewEvent flatId={workspaceId} />;
}
