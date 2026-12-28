"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useChoreBoard } from "@/components/chores/queries";
import { LoadError, LoadingRows } from "@/components/layout/states";
import { DraftNotice } from "@/components/quick-add/draft-notice";
import { useDraft } from "@/components/quick-add/use-draft";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isOpen } from "@/lib/chores";

import { useAddAway } from "./queries";

export function AwayForm({ flatId, myId }: { flatId: string; myId: string }) {
  const router = useRouter();
  const { data: board, error, refetch } = useChoreBoard(flatId);
  const add = useAddAway(flatId);
  const draft = useDraft(flatId, "away");
  const [first, setFirst] = useState(draft?.date ?? "");
  const [last, setLast] = useState(draft?.end_date ?? "");
  const [note, setNote] = useState(draft?.notes ?? "");
  const [cover, setCover] = useState(true);
  const [errors, setErrors] = useState<{ first?: string; last?: string }>({});
  const back = `/w/${flatId}/flatmates`;

  if (error && !board) return <LoadError error={error} onRetry={() => refetch()} />;
  if (!board) return <LoadingRows />;

  const { today } = board;
  const datesOk = first >= today && last >= first;
  const titles = new Map(board.chores.map((c) => [c.id, c.title]));
  const affected = datesOk
    ? board.turns.filter(
        (t) =>
          isOpen(t) &&
          t.status !== "doing" &&
          t.assignee?.user_id === myId &&
          t.due_date >= first &&
          t.due_date <= last,
      )
    : [];
  const names = [...new Set(affected.map((t) => titles.get(t.chore_id)))].join(", ");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const found: typeof errors = {};
    if (!first) found.first = "Pick a date";
    else if (first < today) found.first = "Pick today or a later date";
    if (!last) found.last = "Pick a date";
    else if (last < first) found.last = "This is before your first day away";
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) document.getElementById(firstInvalid)?.focus();
    else {
      add.mutate(
        { starts_on: first, ends_on: last, note: note.trim() || null, cover_chores: cover },
        { onSuccess: () => router.replace(back) },
      );
    }
  }

  const dateField = (id: "first" | "last", label: string, value: string, min: string, set: (v: string) => void) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="date"
        min={min}
        value={value}
        onChange={(e) => set(e.target.value)}
        aria-invalid={!!errors[id]}
        aria-describedby={errors[id] ? `${id}-error` : undefined}
      />
      {errors[id] && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {errors[id]}
        </p>
      )}
    </div>
  );

  return (
    <>
      <Link href={back} className="inline-flex min-h-10 items-center text-sm text-muted-foreground hover:underline">
        ← Flatmates
      </Link>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Going away</h1>
        <p className="text-sm text-muted-foreground">Your flatmates will see that you&apos;re away on these days.</p>
      </header>
      <DraftNotice draft={draft} />
      <form onSubmit={submit} noValidate>
        <fieldset disabled={add.isPending || add.isSuccess} className="space-y-6">
          <div className="grid grid-cols-2 items-start gap-3">
            {dateField("first", "First day away", first, today, setFirst)}
            {dateField("last", "Last day away", last, first || today, setLast)}
          </div>
          <div className="space-y-2">
            <Label htmlFor="note">
              Note <span className="font-normal text-muted-foreground">(optional, your flatmates see it)</span>
            </Label>
            <Input
              id="note"
              placeholder="e.g. Home for the holidays"
              maxLength={100}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={cover}
              onChange={(e) => setCover(e.target.checked)}
              className="mt-0.5 size-5 accent-primary"
            />
            <span className="space-y-1 text-sm">
              <span className="block font-medium">Ask flatmates to cover my chores</span>
              <span className="block text-muted-foreground">
                They can say yes or no. The usual turns carry on when you&apos;re back.
              </span>
            </span>
          </label>
          {datesOk && (
            <p role="status" className="rounded-xl bg-muted p-4 text-sm break-words">
              {affected.length === 0
                ? "None of your chores are planned for those days so far."
                : `${affected.length} ${affected.length === 1 ? "turn" : "turns"} ${cover ? "to cover" : "will stay yours"}: ${names}`}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full">
            {add.isPending ? "Saving…" : "Save"}
          </Button>
        </fieldset>
      </form>
    </>
  );
}
