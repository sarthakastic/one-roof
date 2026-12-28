"use client";

import Link from "next/link";
import { useEffect } from "react";

import { LoadError, LoadingRows } from "@/components/layout/states";
import { Button } from "@/components/ui/button";
import { dayLabel, formatTime } from "@/lib/history";
import { describeNotification, notificationHref } from "@/lib/notifications";
import { cn } from "@/lib/utils";

import { useMarkRead, useNotifications } from "./queries";

/** The reader's notifications from every flat. Opening it marks them as read. */
export function NotificationList({ flatId }: { flatId: string }) {
  const list = useNotifications();
  const { mutate: markRead } = useMarkRead();
  const newest = list.data?.pages[0].items.at(0);
  const newestUnread = newest && !newest.read_at ? newest.id : null;

  useEffect(() => {
    if (newestUnread) markRead(newestUnread);
  }, [newestUnread, markRead]);

  if (list.isError && !list.data) return <LoadError error={list.error} onRetry={() => list.refetch()} />;
  if (!list.data) return <LoadingRows />;
  const items = list.data.pages.flatMap((page) => page.items);

  if (items.length === 0) {
    return (
      <div className="space-y-1 rounded-xl border border-dashed p-6 text-center">
        <p className="font-medium">Nothing yet</p>
        <p className="text-sm text-muted-foreground">
          You&apos;ll hear here when a flatmate asks for a favor, helps you out or gives you a chore.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y overflow-hidden rounded-xl border">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={notificationHref(item)}
              className={cn("flex items-start gap-3 p-4 text-sm hover:bg-muted", !item.read_at && "bg-muted/60")}
            >
              <span className="min-w-0 flex-1 space-y-1">
                <span className={cn("block break-words", !item.read_at && "font-medium")}>
                  {!item.read_at && <span className="sr-only">New: </span>}
                  {describeNotification(item)}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {item.workspace_id !== flatId && `${item.data.workspace_name} · `}
                  <time dateTime={item.created_at}>
                    {dayLabel(item.created_at)}, {formatTime(item.created_at)}
                  </time>
                </span>
              </span>
              {!item.read_at && <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}
            </Link>
          </li>
        ))}
      </ul>
      {list.hasNextPage && (
        <Button variant="outline" onClick={() => list.fetchNextPage()} disabled={list.isFetchingNextPage}>
          {list.isFetchingNextPage ? "Loading…" : "Show older"}
        </Button>
      )}
    </div>
  );
}
