"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { workspaceKeys } from "@/components/workspaces/queries";
import { errorMessage } from "@/lib/api";
import { cancelEvent, createEvent, getCalendar, getEvent, updateEvent, type EventInput } from "@/lib/calendar";

const calendarKey = (flatId: string) => ["workspace", flatId, "calendar"] as const;
const eventKey = (flatId: string, id: string) => [...calendarKey(flatId), "event", id] as const;

export const useCalendar = (flatId: string, start: string, end: string) =>
  useQuery({
    queryKey: [...calendarKey(flatId), start, end],
    queryFn: () => getCalendar(flatId, start, end),
    placeholderData: keepPreviousData,
    // Chores, favors and trips change on other screens, so every visit checks again.
    staleTime: 0,
  });

export const useEvent = (flatId: string, id: string) =>
  useQuery({ queryKey: eventKey(flatId, id), queryFn: () => getEvent(flatId, id) });

function useRefresh(flatId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: calendarKey(flatId) }),
      queryClient.invalidateQueries({ queryKey: workspaceKeys.history(flatId) }),
    ]);
}

/** Adds an event, or changes the one given. */
export function useSaveEvent(flatId: string, id?: string) {
  const refresh = useRefresh(flatId);
  return useMutation({
    mutationFn: (data: EventInput) => (id ? updateEvent(flatId, id, data) : createEvent(flatId, data)),
    onSuccess: refresh,
    onError: (error) => toast.error(errorMessage(error)),
  });
}

export function useCancelEvent(flatId: string) {
  const refresh = useRefresh(flatId);
  return useMutation({
    mutationFn: (id: string) => cancelEvent(flatId, id),
    onSuccess: refresh,
    onError: (error) => toast.error(errorMessage(error)),
  });
}
