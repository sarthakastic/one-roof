"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { workspaceKeys } from "@/components/workspaces/queries";
import { errorMessage } from "@/lib/api";
import {
  changeRequest,
  createRequest,
  listRequests,
  type FavorRequest,
  type RequestAction,
  type RequestInput,
  type RequestList,
} from "@/lib/requests";

const requestsKey = (flatId: string) => ["workspace", flatId, "requests"] as const;

export const useRequests = (flatId: string) =>
  useQuery({ queryKey: requestsKey(flatId), queryFn: () => listRequests(flatId) });

function useRefresh(flatId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: requestsKey(flatId) }),
      queryClient.invalidateQueries({ queryKey: workspaceKeys.history(flatId) }),
    ]);
}

export function useCreateRequest(flatId: string) {
  const refresh = useRefresh(flatId);
  return useMutation({
    mutationFn: (data: RequestInput) => createRequest(flatId, data),
    onSuccess: refresh,
    onError: (error) => toast.error(errorMessage(error)),
  });
}

const DONE_MESSAGE: Record<RequestAction, (request: FavorRequest) => string> = {
  accept: (r) => `Thanks! ${r.requester.name} knows you're on it`,
  decline: () => "OK. Everyone can offer now",
  release: () => "OK. Everyone can offer now",
  done: (r) => `“${r.title}” is done 🎉`,
  cancel: (r) => `“${r.title}” is closed`,
  reopen: (r) => `“${r.title}” is open again`,
};

export function useChangeRequest(flatId: string) {
  const queryClient = useQueryClient();
  const refresh = useRefresh(flatId);
  // The messages live here because the card that was tapped moves to another section.
  const mutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: RequestAction }) => changeRequest(flatId, id, action),
    onSuccess: (saved, { action }) => {
      queryClient.setQueryData<RequestList>(
        requestsKey(flatId),
        (list) => list && { ...list, requests: list.requests.map((r) => (r.id === saved.id ? saved : r)) },
      );
      const canUndo = action === "done" || action === "cancel";
      toast(DONE_MESSAGE[action](saved), {
        position: "bottom-center",
        duration: 6000,
        action: canUndo && { label: "Undo", onClick: () => mutation.mutate({ id: saved.id, action: "reopen" }) },
      });
    },
    onError: (error) => toast.error(errorMessage(error)),
    // Also after an error: a flatmate probably got there first.
    onSettled: refresh,
  });
  return mutation;
}
