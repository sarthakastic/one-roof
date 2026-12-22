"use client";

import { useMe } from "@/components/auth/use-me";
import { LoadError, LoadingRows } from "@/components/layout/states";
import { Button } from "@/components/ui/button";
import { describeActivity, formatTime, groupByDay } from "@/lib/history";

import { useHistory } from "./queries";

/** The flat's history, newest first. `limit` shows a short preview without paging. */
export function HistoryList({ workspaceId, limit }: { workspaceId: string; limit?: number }) {
  const { me } = useMe();
  const history = useHistory(workspaceId);

  if (history.isError && !history.data) return <LoadError error={history.error} onRetry={() => history.refetch()} />;
  if (!history.data || !me) return <LoadingRows />;

  const items = history.data.pages.flatMap((page) => page.items).slice(0, limit);

  return (
    <div className="space-y-6">
      {groupByDay(items).map((group) => (
        <section key={group.label} className="space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">{group.label}</h3>
          <ul className="space-y-3">
            {group.items.map((item) => (
              <li key={item.id} className="flex items-baseline justify-between gap-4 text-sm">
                <span className="min-w-0 break-words">{describeActivity(item, me.id)}</span>
                <time dateTime={item.created_at} className="shrink-0 text-xs text-muted-foreground">
                  {formatTime(item.created_at)}
                </time>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!limit && history.hasNextPage && (
        <Button variant="outline" onClick={() => history.fetchNextPage()} disabled={history.isFetchingNextPage}>
          {history.isFetchingNextPage ? "Loading…" : "Show older"}
        </Button>
      )}
    </div>
  );
}
