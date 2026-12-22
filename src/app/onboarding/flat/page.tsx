"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { AuthShell } from "@/components/auth/auth-shell";
import { useMe } from "@/components/auth/use-me";
import { useSignOut } from "@/components/auth/use-sign-out";
import { useWorkspaces, workspaceKeys } from "@/components/workspaces/queries";
import { WorkspaceForm } from "@/components/workspaces/workspace-form";
import { errorMessage } from "@/lib/api";
import { createWorkspace } from "@/lib/workspaces";

export default function CreateFlatPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const signOut = useSignOut();
  useMe(); // people without a name go to profile setup first
  const { data } = useWorkspaces();
  const hasFlats = !!data && data.current.length + data.past.length > 0;

  const create = useMutation({
    mutationFn: createWorkspace,
    onSuccess: (flat) => {
      queryClient.setQueryData(workspaceKeys.detail(flat.id), flat);
      queryClient.invalidateQueries({ queryKey: workspaceKeys.list });
      router.replace(`/w/${flat.id}`);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const linkStyle = "text-sm text-muted-foreground underline-offset-4 hover:underline";
  return (
    <AuthShell title="Create your flat" description="You'll be its admin. You can change all of this later.">
      <WorkspaceForm
        submitLabel="Create flat"
        busyLabel="Creating…"
        busy={create.isPending || create.isSuccess}
        onSubmit={(input) => create.mutate(input)}
      />
      <div className="mt-4 text-center">
        {hasFlats ? (
          <Link href="/flats" className={linkStyle}>
            Back to your flats
          </Link>
        ) : (
          <button type="button" onClick={signOut} className={linkStyle}>
            Sign out
          </button>
        )}
      </div>
    </AuthShell>
  );
}
