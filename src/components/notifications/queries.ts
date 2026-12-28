"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { workspaceKeys } from "@/components/workspaces/queries";
import { countUnread, listNotifications, markRead } from "@/lib/notifications";

const UNREAD_KEY = ["notifications", "unread"];
const LIST_KEY = ["notifications", "list"];

/** Checks every 30 seconds while the app is on screen, and when the person comes back to it. */
export const useUnreadCount = () =>
  useQuery({ queryKey: UNREAD_KEY, queryFn: countUnread, refetchInterval: 30_000 }).data?.count ?? null;

/** Something new for the reader usually means the flat changed, so reload what's on screen. */
export function useRefreshOnNews(flatId: string) {
  const queryClient = useQueryClient();
  const count = useUnreadCount();
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (count !== null && last.current !== null && count > last.current) {
      queryClient.invalidateQueries({ queryKey: workspaceKeys.all(flatId) });
      queryClient.invalidateQueries({ queryKey: LIST_KEY });
    }
    last.current = count;
  }, [count, flatId, queryClient]);
}

export const useNotifications = () =>
  useInfiniteQuery({
    queryKey: LIST_KEY,
    queryFn: ({ pageParam }) => listNotifications(pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (page) => page.next_cursor,
    // Loaded afresh on each visit, so ones already seen don't show as new again.
    gcTime: 0,
  });

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markRead,
    onMutate: () => queryClient.cancelQueries({ queryKey: UNREAD_KEY }),
    onSuccess: (unread) => queryClient.setQueryData(UNREAD_KEY, unread),
  });
}
