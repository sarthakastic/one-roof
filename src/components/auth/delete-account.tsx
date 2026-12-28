"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/workspaces/confirm-dialog";
import { deleteMe, errorMessage } from "@/lib/api";
import { createClient } from "@/lib/supabase/client";

export function DeleteAccount() {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);

  const remove = useMutation({
    mutationFn: deleteMe,
    onSuccess: async () => {
      // The login is already gone on the server, so only this browser needs clearing.
      await createClient()
        .auth.signOut({ scope: "local" })
        .catch(() => {});
      queryClient.clear();
      window.location.assign("/");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <section aria-labelledby="delete-account" className="space-y-3 rounded-xl border p-4">
      <div className="space-y-1">
        <h2 id="delete-account" className="font-medium">
          Delete account
        </h2>
        <p className="text-sm text-muted-foreground">
          Erases your login, email, phone number and profile name, and takes you out of all your flats. Each flat keeps
          its history, including your name in it.
        </p>
      </div>
      <Button
        variant="destructive"
        className="h-10"
        disabled={remove.isPending || remove.isSuccess}
        onClick={() => setConfirming(true)}
      >
        {remove.isPending ? "Deleting…" : "Delete account"}
      </Button>
      <ConfirmDialog
        open={confirming}
        title="Delete your account?"
        description="This can't be undone. You'll leave all your flats and lose access to their history. Logging in again starts a new, empty account."
        confirmLabel="Delete account"
        onConfirm={() => remove.mutate()}
        onClose={() => setConfirming(false)}
      />
    </section>
  );
}
