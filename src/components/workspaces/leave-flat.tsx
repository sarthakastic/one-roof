"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { endStay } from "@/lib/workspaces";

import { ConfirmDialog } from "./confirm-dialog";
import { useMembers, workspaceKeys } from "./queries";

export function LeaveFlat({ workspaceId, myId }: { workspaceId: string; myId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: members } = useMembers(workspaceId);
  const [confirming, setConfirming] = useState(false);

  const leave = useMutation({
    mutationFn: () => endStay(workspaceId, myId),
    onSuccess: async () => {
      router.replace("/flats");
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.list });
      queryClient.removeQueries({ queryKey: workspaceKeys.all(workspaceId) });
      toast.success("You've left the flat");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  if (!members) return null;
  const alone = members.length === 1;
  const isOnlyAdmin = !members.some((m) => m.role === "admin" && m.user_id !== myId);
  const mustHandOver = isOnlyAdmin && !alone;

  return (
    <section aria-labelledby="leave" className="space-y-3 rounded-xl border p-4">
      <div className="space-y-1">
        <h2 id="leave" className="font-medium">
          Leave this flat
        </h2>
        <p className="text-sm text-muted-foreground">
          {mustHandOver
            ? "You're the only admin. Make someone else an admin on the Flatmates page first."
            : "You'll still be able to see its history up to the day you leave."}
        </p>
      </div>
      <Button
        variant="destructive"
        disabled={mustHandOver || leave.isPending || leave.isSuccess}
        onClick={() => setConfirming(true)}
      >
        Leave flat
      </Button>
      <ConfirmDialog
        open={confirming}
        title="Leave this flat?"
        description={
          alone
            ? "You're the last person here, so the flat will be archived. Its history stays in your past flats."
            : "You'll lose access to the flat. Its history up to now stays in your past flats."
        }
        confirmLabel="Leave"
        onConfirm={() => leave.mutate()}
        onClose={() => setConfirming(false)}
      />
    </section>
  );
}
