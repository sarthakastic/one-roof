"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { LoadError, LoadingRows } from "@/components/layout/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/workspaces/confirm-dialog";
import { describePeople, describeRepeat, dueLabel } from "@/lib/chores";
import { cn } from "@/lib/utils";

import { ChoreMissing } from "./chore-missing";
import { useArchiveChore, useChoreBoard } from "./queries";

export function ChoreDetails({ flatId, choreId }: { flatId: string; choreId: string }) {
  const router = useRouter();
  const { data: board, error, refetch } = useChoreBoard(flatId);
  const archive = useArchiveChore(flatId);
  const [confirming, setConfirming] = useState(false);

  if (error && !board) return <LoadError error={error} onRetry={() => refetch()} />;
  // Archiving removes the chore from the board just before this page closes.
  if (!board || archive.isSuccess) return <LoadingRows />;
  const chore = board.chores.find((c) => c.id === choreId);
  if (!chore) return <ChoreMissing flatId={flatId} />;

  const next = board.turns.filter((t) => t.chore_id === choreId && t.status === "pending" && t.due_date >= board.today);

  return (
    <>
      <Link
        href={`/w/${flatId}/chores`}
        className="inline-flex min-h-10 items-center text-sm text-muted-foreground hover:underline"
      >
        ← Chores
      </Link>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight break-words">{chore.title}</h1>
        <p className="text-sm text-muted-foreground">{describeRepeat(chore)}</p>
      </header>
      {chore.notes && <p className="rounded-xl bg-muted p-4 text-sm break-words">{chore.notes}</p>}

      <section aria-labelledby="who" className="space-y-1">
        <h2 id="who" className="font-medium">
          Who does it
        </h2>
        <p className="text-sm break-words">{describePeople(chore.people.map((p) => p.name))}</p>
      </section>

      {next.length > 0 && (
        <section aria-labelledby="next" className="space-y-2">
          <h2 id="next" className="font-medium">
            Next turns
          </h2>
          <ul className="divide-y rounded-xl border">
            {next.slice(0, 7).map((turn) => (
              <li key={turn.id} className="flex justify-between gap-4 p-4 text-sm">
                <span>{dueLabel(turn.due_date, board.today)}</span>
                <span className="min-w-0 truncate text-muted-foreground">{turn.assignee?.name ?? "Unassigned"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {chore.can_edit && (
        <div className="flex flex-wrap gap-2">
          <Link href={`/w/${flatId}/chores/${choreId}/edit`} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
            Edit
          </Link>
          <Button variant="destructive" size="lg" disabled={archive.isPending} onClick={() => setConfirming(true)}>
            Archive
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        title={`Archive ${chore.title}?`}
        description="It will stop coming up for everyone. What was already done stays in the flat's history."
        confirmLabel="Archive"
        onConfirm={() =>
          archive.mutate(choreId, {
            onSuccess: () => {
              toast.success("Chore archived");
              router.replace(`/w/${flatId}/chores`);
            },
          })
        }
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
