"use client";

import { useParams } from "next/navigation";

import { NotificationList } from "@/components/notifications/notification-list";

export default function NotificationsPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
      <NotificationList flatId={workspaceId} />
    </>
  );
}
