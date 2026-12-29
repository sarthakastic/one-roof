"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { LoadError, LoadingRows } from "@/components/layout/states";
import { DraftNotice } from "@/components/quick-add/draft-notice";
import { FormKindSwitch } from "@/components/quick-add/form-kind-switch";
import { useDraft } from "@/components/quick-add/use-draft";
import { useMembers } from "@/components/workspaces/queries";
import type { ChoreInput } from "@/lib/chores";

import { ChoreForm } from "./chore-form";
import { ChoreMissing } from "./chore-missing";
import { useChoreBoard, useSaveChore } from "./queries";

/** Adds a chore, or edits the one named in the URL. */
export function ChoreEditor() {
  const { workspaceId, choreId } = useParams<{ workspaceId: string; choreId?: string }>();
  const router = useRouter();
  const board = useChoreBoard(workspaceId);
  const members = useMembers(workspaceId);
  const draft = useDraft(workspaceId, "chore");
  const save = useSaveChore(workspaceId, choreId);
  const back = `/w/${workspaceId}/chores${choreId ? `/${choreId}` : ""}`;
  const error = (!board.data && board.error) || (!members.data && members.error);

  if (error) {
    return (
      <LoadError
        error={error}
        onRetry={() => {
          board.refetch();
          members.refetch();
        }}
      />
    );
  }
  if (!board.data || !members.data) return <LoadingRows />;

  const chore = choreId ? board.data.chores.find((c) => c.id === choreId) : undefined;
  if (choreId && !chore?.can_edit) return <ChoreMissing flatId={workspaceId} exists={!!chore} />;

  const { today } = board.data;
  const drafted = !choreId && draft ? { ...draft, start_date: draft.date ?? today } : undefined;

  function submit(data: ChoreInput) {
    save.mutate(data, {
      onSuccess: () => {
        toast.success(choreId ? "Changes saved" : "Chore added");
        router.replace(back);
      },
    });
  }

  return (
    <>
      <Link href={back} className="inline-flex min-h-10 items-center text-sm text-muted-foreground hover:underline">
        ← Back
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">{choreId ? "Edit chore" : "Add a chore"}</h1>
      {drafted && <DraftNotice draft={draft} />}
      <ChoreForm
        key={choreId}
        initial={chore ? { ...chore, people: chore.people.map((p) => p.user_id) } : drafted}
        flatmates={members.data}
        today={today}
        submitLabel={choreId ? "Save changes" : "Add chore"}
        busy={save.isPending || save.isSuccess}
        onSubmit={submit}
        top={
          choreId
            ? undefined
            : ({ start_date, ...values }) => (
                <FormKindSwitch
                  flatId={workspaceId}
                  kind="chore"
                  today={today}
                  values={{ ...values, date: start_date || null }}
                  draft={draft}
                />
              )
        }
      />
    </>
  );
}
