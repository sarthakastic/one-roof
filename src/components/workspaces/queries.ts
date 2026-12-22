"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { errorMessage } from "@/lib/api";
import {
  changeRole,
  endStay,
  getHistory,
  getWorkspace,
  listMembers,
  listWorkspaces,
  setHidden,
  type Member,
  type MemberRole,
  type WorkspaceList,
} from "@/lib/workspaces";

export const workspaceKeys = {
  list: ["workspaces"] as const,
  detail: (id: string) => ["workspace", id, "detail"] as const,
  members: (id: string) => ["workspace", id, "members"] as const,
  invite: (id: string) => ["workspace", id, "invite"] as const,
  history: (id: string) => ["workspace", id, "history"] as const,
  /** Everything about one flat. */
  all: (id: string) => ["workspace", id] as const,
};

export const useWorkspaces = () => useQuery({ queryKey: workspaceKeys.list, queryFn: listWorkspaces });

export const useWorkspace = (id: string) =>
  useQuery({ queryKey: workspaceKeys.detail(id), queryFn: () => getWorkspace(id) });

export const useMembers = (id: string) =>
  useQuery({ queryKey: workspaceKeys.members(id), queryFn: () => listMembers(id) });

export const useHistory = (id: string) =>
  useInfiniteQuery({
    queryKey: workspaceKeys.history(id),
    queryFn: ({ pageParam }) => getHistory(id, pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (page) => page.next_cursor,
  });

/** Updates the member list straight away and puts it back if the server says no. */
function useMemberMutation<T extends { userId: string }>(
  workspaceId: string,
  mutationFn: (input: T) => Promise<unknown>,
  apply: (members: Member[], input: T) => Member[],
) {
  const queryClient = useQueryClient();
  const key = workspaceKeys.members(workspaceId);
  return useMutation({
    mutationFn,
    onMutate: async (input: T) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Member[]>(key);
      if (previous) queryClient.setQueryData(key, apply(previous, input));
      return { previous };
    },
    onError: (error, _input, context) => {
      queryClient.setQueryData(key, context?.previous);
      toast.error(errorMessage(error));
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: workspaceKeys.all(workspaceId) }),
        queryClient.invalidateQueries({ queryKey: workspaceKeys.list }),
      ]),
  });
}

export const useChangeRole = (workspaceId: string) =>
  useMemberMutation(
    workspaceId,
    ({ userId, role }: { userId: string; role: MemberRole }) => changeRole(workspaceId, userId, role),
    (members, { userId, role }) => members.map((m) => (m.user_id === userId ? { ...m, role } : m)),
  );

export const useRemoveMember = (workspaceId: string) =>
  useMemberMutation(
    workspaceId,
    ({ userId }: { userId: string }) => endStay(workspaceId, userId),
    (members, { userId }) => members.filter((m) => m.user_id !== userId),
  );

/** Hide a past flat from the dashboard, or bring it back. */
export function useSetHidden() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, hidden }: { id: string; hidden: boolean }) => setHidden(id, hidden),
    onMutate: async ({ id, hidden }) => {
      await queryClient.cancelQueries({ queryKey: workspaceKeys.list });
      const previous = queryClient.getQueryData<WorkspaceList>(workspaceKeys.list);
      if (previous) {
        queryClient.setQueryData<WorkspaceList>(workspaceKeys.list, {
          ...previous,
          past: previous.past.map((w) => (w.id === id ? { ...w, hidden } : w)),
        });
      }
      return { previous };
    },
    onError: (error, _input, context) => {
      queryClient.setQueryData(workspaceKeys.list, context?.previous);
      toast.error(errorMessage(error));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: workspaceKeys.list }),
  });
}
