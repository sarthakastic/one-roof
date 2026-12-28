"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { workspaceKeys } from "@/components/workspaces/queries";
import { errorMessage } from "@/lib/api";
import { addAway, endAway, getAvailability, setPresence, type Availability } from "@/lib/availability";

const availabilityKey = (flatId: string) => ["workspace", flatId, "availability"] as const;

export const useAvailability = (flatId: string) =>
  useQuery({ queryKey: availabilityKey(flatId), queryFn: () => getAvailability(flatId) });

function useAvailabilityMutation<T>(flatId: string, mutationFn: (input: T) => Promise<Availability>, done: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (saved) => {
      queryClient.setQueryData(availabilityKey(flatId), saved);
      toast.success(done);
      // Trips move chores and are in the history.
      return queryClient.invalidateQueries({ queryKey: workspaceKeys.all(flatId) });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

export const useSetPresence = (flatId: string) =>
  useAvailabilityMutation(flatId, (data: Parameters<typeof setPresence>[1]) => setPresence(flatId, data), "Status saved");
export const useAddAway = (flatId: string) =>
  useAvailabilityMutation(flatId, (data: Parameters<typeof addAway>[1]) => addAway(flatId, data), "Your flatmates can see you'll be away");
export const useEndAway = (flatId: string) =>
  useAvailabilityMutation(flatId, (id: string) => endAway(flatId, id), "You're no longer marked as away");
