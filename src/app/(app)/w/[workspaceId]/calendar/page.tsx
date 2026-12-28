"use client";

import { useParams } from "next/navigation";

import { useMe } from "@/components/auth/use-me";
import { CalendarScreen } from "@/components/calendar/calendar-screen";
import { LoadingRows } from "@/components/layout/states";

export default function CalendarPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { me } = useMe();
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
      {me ? <CalendarScreen flatId={workspaceId} myId={me.id} /> : <LoadingRows />}
    </>
  );
}
