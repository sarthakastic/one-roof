"use client";

import { Bell } from "lucide-react";
import Link from "next/link";

import { useUnreadCount } from "./queries";

export function NotificationBell({ flatId }: { flatId: string }) {
  const count = useUnreadCount() ?? 0;
  return (
    <Link
      href={`/w/${flatId}/notifications`}
      aria-label={count ? `Notifications, ${count} new` : "Notifications"}
      className="relative flex size-11 shrink-0 items-center justify-center rounded-lg outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Bell aria-hidden className="size-5" />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] font-medium text-primary-foreground"
        >
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}
