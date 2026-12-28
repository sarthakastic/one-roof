"use client";

import { useParams } from "next/navigation";

import { useMe } from "@/components/auth/use-me";
import { EventDetails } from "@/components/calendar/event-details";
import { LoadingRows } from "@/components/layout/states";

export default function EventPage() {
  const { workspaceId, eventId } = useParams<{ workspaceId: string; eventId: string }>();
  const { me } = useMe();
  return me ? <EventDetails flatId={workspaceId} eventId={eventId} myId={me.id} /> : <LoadingRows />;
}
