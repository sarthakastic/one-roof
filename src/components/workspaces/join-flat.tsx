"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

import { DoorDrawing } from "@/components/art/drawings";
import { AuthShell } from "@/components/auth/auth-shell";
import { ME_KEY } from "@/components/auth/use-me";
import { LoadError, LoadingRows } from "@/components/layout/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { ApiError, errorMessage, getMe } from "@/lib/api";
import { joinInvite, previewInvite } from "@/lib/invites";
import { withNext } from "@/lib/next-path";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

import { workspaceKeys } from "./queries";

async function isLoggedIn() {
  const { data } = await createClient().auth.getSession();
  return !!data.session;
}

/** Shown before login too, so people can see what they're joining. */
export function JoinFlat({ code }: { code: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const here = `/invite/${encodeURIComponent(code)}`;

  const { data, error, refetch } = useQuery({
    queryKey: ["invite", code],
    queryFn: async () => {
      const [invite, loggedIn] = await Promise.all([previewInvite(code), isLoggedIn()]);
      return { ...invite, loggedIn };
    },
    // The answer changes after logging in, so never reuse an old one.
    staleTime: 0,
    gcTime: 0,
  });

  const joinedId = data?.workspace_id;
  useEffect(() => {
    if (joinedId) router.replace(`/w/${joinedId}`);
  }, [joinedId, router]);

  const join = useMutation({
    mutationFn: async () => {
      if (!(await isLoggedIn())) return withNext("/login", here);
      const me = await getMe();
      queryClient.setQueryData(ME_KEY, me);
      if (me.needs_profile) return withNext("/onboarding/profile", here);
      const { workspace_id } = await joinInvite(code);
      // Someone rejoining may still have the flat's old "no access" answers saved.
      queryClient.removeQueries({ queryKey: workspaceKeys.all(workspace_id) });
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.list });
      toast.success("Welcome to the flat!");
      return `/w/${workspace_id}`;
    },
    // Replace the invite page, or Back would return to it and bounce forward again.
    onSuccess: (path) => router.replace(path),
    onError: (err) => {
      toast.error(errorMessage(err));
      refetch(); // the link may have just been cancelled
    },
  });

  if (error instanceof ApiError && (error.status === 404 || error.status === 410)) {
    return (
      <AuthShell title="This invite doesn't work" description={`${error.message}. Ask your flatmate for a new one.`}>
        <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
          Go to One Roof
        </Link>
      </AuthShell>
    );
  }
  if (!data || joinedId) {
    return (
      <AuthShell title="Opening your invite">
        {error ? <LoadError error={error} onRetry={() => refetch()} /> : <LoadingRows rows={1} />}
      </AuthShell>
    );
  }
  return (
    <AuthShell
      art={<DoorDrawing className="mb-4" />}
      title={`Join ${data.workspace_name}`}
      description={`${data.inviter_name} invited you to their flat on One Roof.`}
    >
      <Button className="w-full" size="lg" disabled={join.isPending} onClick={() => join.mutate()}>
        {join.isPending ? "Joining…" : "Join flat"}
      </Button>
      {!data.loggedIn && (
        <p className="mt-3 text-center text-sm text-muted-foreground">You&apos;ll log in first.</p>
      )}
    </AuthShell>
  );
}
