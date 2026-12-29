"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { toast } from "sonner";

import { useMe } from "@/components/auth/use-me";
import { LeaveFlat } from "@/components/workspaces/leave-flat";
import { useWorkspace, workspaceKeys } from "@/components/workspaces/queries";
import { WorkspaceForm } from "@/components/workspaces/workspace-form";
import { errorMessage } from "@/lib/api";
import { PROPERTY_TYPES, updateWorkspace, type Workspace, type WorkspaceInput } from "@/lib/workspaces";

export default function FlatSettingsPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { me } = useMe();
  const { data: flat } = useWorkspace(workspaceId);
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: (input: WorkspaceInput) => updateWorkspace(workspaceId, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(workspaceKeys.detail(workspaceId), updated);
      queryClient.invalidateQueries({ queryKey: workspaceKeys.history(workspaceId) });
      queryClient.invalidateQueries({ queryKey: workspaceKeys.list });
      toast.success("Changes saved");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  if (!flat || !me) return null;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Flat settings</h1>
      {flat.role === "admin" ? (
        <WorkspaceForm
          key={workspaceId}
          initial={flat}
          submitLabel="Save changes"
          busyLabel="Saving…"
          busy={save.isPending}
          onSubmit={(input) => save.mutate(input)}
        />
      ) : (
        <FlatDetails flat={flat} />
      )}
      {!me.is_demo && <LeaveFlat workspaceId={workspaceId} myId={me.id} />}
    </>
  );
}

function FlatDetails({ flat }: { flat: Workspace }) {
  const rows = [
    ["Name", flat.name],
    ["Type", PROPERTY_TYPES[flat.property_type]],
    ["City", flat.city],
    ["Residents", flat.resident_count],
    ["Address", flat.address ?? "Not added"],
  ];
  return (
    <div className="space-y-3">
      <dl className="divide-y rounded-xl border">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 p-4 text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 text-right break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">Only admins can change these.</p>
    </div>
  );
}
