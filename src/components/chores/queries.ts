"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { workspaceKeys } from "@/components/workspaces/queries";
import { errorMessage } from "@/lib/api";
import {
  answerCover,
  applyChange,
  archiveChore,
  createChore,
  getChoreBoard,
  updateChore,
  updateTurn,
  type ChoreBoard,
  type ChoreInput,
  type PersonRef,
  type Turn,
  type TurnChange,
} from "@/lib/chores";

import { dismissUndo } from "./toast-with-undo";

export const choresKey = (flatId: string) => ["workspace", flatId, "chores"] as const;

export const useChoreBoard = (flatId: string) =>
  useQuery({ queryKey: choresKey(flatId), queryFn: () => getChoreBoard(flatId) });

function useRefresh(flatId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: choresKey(flatId) }),
      queryClient.invalidateQueries({ queryKey: workspaceKeys.history(flatId) }),
    ]);
}

export function useSaveChore(flatId: string, choreId?: string) {
  const refresh = useRefresh(flatId);
  return useMutation({
    mutationFn: (data: ChoreInput) => (choreId ? updateChore(flatId, choreId, data) : createChore(flatId, data)),
    onSuccess: refresh,
    onError: (error) => toast.error(errorMessage(error)),
  });
}

export function useArchiveChore(flatId: string) {
  const refresh = useRefresh(flatId);
  return useMutation({
    mutationFn: (choreId: string) => archiveChore(flatId, choreId),
    onSuccess: refresh,
    onError: (error) => toast.error(errorMessage(error)),
  });
}

export function useAnswerCover(flatId: string) {
  const refresh = useRefresh(flatId);
  return useMutation({
    mutationFn: ({ turnIds, accept }: { turnIds: string[]; accept: boolean; title: string }) =>
      answerCover(flatId, turnIds, accept),
    onSuccess: (_, { accept, title }) =>
      toast.success(accept ? `Thanks! ${title} is yours while they're away` : "OK. Thanks for letting us know"),
    onError: (error) => toast.error(errorMessage(error)),
    // Also after an error: a flatmate probably got there first.
    onSettled: refresh,
  });
}

/** Shows the change straight away and puts that turn back if the server says no. */
export function useChangeTurn(flatId: string, me: PersonRef) {
  const queryClient = useQueryClient();
  const refresh = useRefresh(flatId);
  const key = choresKey(flatId);
  const mutationKey = ["change-turn", flatId];
  const isLast = () => queryClient.isMutating({ mutationKey }) === 1;

  const replace = (next: Turn) =>
    queryClient.setQueryData<ChoreBoard>(
      key,
      (board) => board && { ...board, turns: board.turns.map((t) => (t.id === next.id ? next : t)) },
    );

  return useMutation({
    mutationKey,
    // One at a time, so a quick move and undo reach the server in that order.
    scope: { id: `turns-${flatId}` },
    mutationFn: ({ turn, change }: { turn: Turn; change: TurnChange }) => updateTurn(flatId, turn.id, change),
    onMutate: async ({ turn, change }) => {
      await queryClient.cancelQueries({ queryKey: key });
      replace(applyChange(turn, change, me));
    },
    onSuccess: (saved) => {
      if (isLast()) replace(saved);
    },
    // Only this turn: others may have been ticked off in the meantime.
    onError: (error, { turn }) => {
      replace(turn);
      dismissUndo();
      toast.error(errorMessage(error));
    },
    // While more taps are being saved, a refresh would briefly undo them on screen.
    onSettled: () => (isLast() ? refresh() : undefined),
  });
}
