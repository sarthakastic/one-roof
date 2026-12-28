"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, MessageCircle, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { LoadError } from "@/components/layout/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/history";
import { cancelInvite, createInvite, getInvite, inviteUrl, whatsAppShareUrl, type Invite } from "@/lib/invites";
import { cn } from "@/lib/utils";

import { ConfirmDialog } from "./confirm-dialog";
import { workspaceKeys } from "./queries";

type Props = { workspaceId: string; flatName: string; showWhatsApp: boolean };

/** Lets admins create, share and cancel the flat's invite link. */
export function InvitePanel({ workspaceId, flatName, showWhatsApp }: Props) {
  const queryClient = useQueryClient();
  const key = workspaceKeys.invite(workspaceId);
  const { data: invite, error, refetch } = useQuery({ queryKey: key, queryFn: () => getInvite(workspaceId) });
  const [confirming, setConfirming] = useState(false);

  const done = (next: Invite | null) => {
    queryClient.setQueryData(key, next);
    queryClient.invalidateQueries({ queryKey: workspaceKeys.history(workspaceId) });
  };
  const onError = (err: Error) => toast.error(errorMessage(err));
  const create = useMutation({ mutationFn: () => createInvite(workspaceId), onSuccess: done, onError });
  const cancel = useMutation({
    mutationFn: () => cancelInvite(workspaceId),
    onSuccess: () => {
      done(null);
      toast.success("Invite link cancelled");
    },
    onError,
  });

  if (error && invite === undefined) return <LoadError error={error} onRetry={() => refetch()} />;
  if (invite === undefined) return <Skeleton className="h-28 w-full rounded-xl" />;

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy. Select the link and copy it yourself.");
    }
  }

  return (
    <section aria-labelledby="invite" className="space-y-3 rounded-xl border p-4">
      <div className="space-y-1">
        <h2 id="invite" className="font-medium">
          Invite flatmates
        </h2>
        <p className="text-sm text-muted-foreground">
          {invite
            ? `Anyone with this link can join until ${formatDate(invite.expires_at)}.`
            : "Create a link and send it to your flatmates. It works for 7 days."}
        </p>
      </div>
      {invite ? (
        <>
          <Input
            readOnly
            aria-label="Invite link"
            value={inviteUrl(invite.code)}
            onFocus={(e) => e.target.select()}
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => copy(inviteUrl(invite.code))}>
              <Copy aria-hidden /> Copy link
            </Button>
            {showWhatsApp ? (
              <a
                href={whatsAppShareUrl(flatName, inviteUrl(invite.code))}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "outline" }))}
              >
                <MessageCircle aria-hidden /> Share on WhatsApp
              </a>
            ) : (
              <Button variant="outline" disabled aria-describedby="whatsapp-soon">
                <MessageCircle aria-hidden /> Share on WhatsApp
              </Button>
            )}
            <Button variant="ghost" disabled={cancel.isPending} onClick={() => setConfirming(true)}>
              Cancel link
            </Button>
          </div>
          {!showWhatsApp && (
            <p id="whatsapp-soon" className="text-xs text-muted-foreground">
              WhatsApp features will be enabled soon.
            </p>
          )}
        </>
      ) : (
        <Button disabled={create.isPending} onClick={() => create.mutate()}>
          <UserPlus aria-hidden /> {create.isPending ? "Creating…" : "Create invite link"}
        </Button>
      )}
      <ConfirmDialog
        open={confirming}
        title="Cancel this invite link?"
        description="It will stop working for everyone you've sent it to. You can create a new one any time."
        confirmLabel="Cancel link"
        cancelLabel="Keep link"
        onConfirm={() => cancel.mutate()}
        onClose={() => setConfirming(false)}
      />
    </section>
  );
}
