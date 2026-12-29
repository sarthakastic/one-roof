"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { PillOption } from "@/components/chores/pill-option";
import { useAvailability } from "@/components/availability/queries";
import { LoadError, LoadingRows } from "@/components/layout/states";
import { DraftNotice } from "@/components/quick-add/draft-notice";
import { FormKindSwitch } from "@/components/quick-add/form-kind-switch";
import { useDraft } from "@/components/quick-add/use-draft";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { describePerson } from "@/lib/availability";
import { useMembers } from "@/components/workspaces/queries";

import { useCreateRequest, useRequests } from "./queries";

export function RequestForm({ flatId, myId }: { flatId: string; myId: string }) {
  const router = useRouter();
  const list = useRequests(flatId);
  const members = useMembers(flatId);
  const { data: availability } = useAvailability(flatId);
  const create = useCreateRequest(flatId);
  const draft = useDraft(flatId, "favor");
  const [title, setTitle] = useState(draft?.title ?? "");
  const [notes, setNotes] = useState(draft?.notes ?? "");
  const [neededBy, setNeededBy] = useState(draft?.date ?? "");
  const [neededTime, setNeededTime] = useState(draft?.time?.slice(0, 5) ?? "");
  const [askedId, setAskedId] = useState<string | null>(draft?.people[0] ?? null);
  const [errors, setErrors] = useState<{ title?: string; needed_by?: string }>({});

  const error = (!list.data && list.error) || (!members.data && members.error);
  if (error) {
    return (
      <LoadError
        error={error}
        onRetry={() => {
          list.refetch();
          members.refetch();
        }}
      />
    );
  }
  if (!list.data || !members.data) return <LoadingRows />;

  const { today } = list.data;
  const flatmates = members.data.filter((m) => m.user_id !== myId);
  const asked = availability?.people.find((p) => p.user_id === askedId);
  const askedStatus = asked && describePerson(asked, availability!.today);
  const back = `/w/${flatId}/requests`;
  const busy = create.isPending || create.isSuccess;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const found: typeof errors = {};
    if (!title.trim()) found.title = "Say what you need";
    if (neededBy && neededBy < today) found.needed_by = "Pick today or a later date";
    if (neededTime && !neededBy) found.needed_by = "Pick a date for that time";
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }
    create.mutate(
      {
        title: title.trim(),
        notes: notes.trim() || null,
        needed_by: neededBy || null,
        needed_time: neededTime || null,
        asked_id: askedId,
      },
      {
        onSuccess: ({ asked }) => {
          toast.success(asked ? `${asked.name} has been asked` : "Your flatmates have been asked");
          router.replace(back);
        },
      },
    );
  }

  const field = (id: keyof typeof errors) => ({
    id,
    "aria-invalid": !!errors[id],
    "aria-describedby": errors[id] ? `${id}-error` : undefined,
  });
  const errorText = (id: keyof typeof errors) =>
    errors[id] && (
      <p id={`${id}-error`} className="text-sm text-destructive">
        {errors[id]}
      </p>
    );

  return (
    <>
      <Link href={back} className="inline-flex min-h-10 items-center text-sm text-muted-foreground hover:underline">
        ← Requests
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Ask for a favor</h1>
      <DraftNotice draft={draft} />
      <form onSubmit={submit} noValidate>
        <fieldset disabled={busy} className="space-y-6">
          <FormKindSwitch
            flatId={flatId}
            kind="favor"
            today={today}
            values={{
              title: title.trim(),
              notes: notes.trim() || null,
              date: neededBy || null,
              time: neededTime || null,
              people: askedId ? [askedId] : [],
            }}
            draft={draft}
          />
          <div className="space-y-2">
            <Label htmlFor="title">What do you need?</Label>
            <Input
              {...field("title")}
              placeholder="e.g. Pick up milk on your way home"
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            {errorText("title")}
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Who are you asking?</legend>
            {flatmates.length === 0 && (
              <p className="text-sm text-muted-foreground">
                You live here alone so far.{" "}
                <Link href={`/w/${flatId}/flatmates`} className="underline">
                  Invite your flatmates
                </Link>{" "}
                and they&apos;ll see it when they join.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <PillOption type="radio" name="asked" checked={askedId === null} onChange={() => setAskedId(null)}>
                Everyone
              </PillOption>
              {flatmates.map((person) => (
                <PillOption
                  key={person.user_id}
                  type="radio"
                  name="asked"
                  checked={askedId === person.user_id}
                  onChange={() => setAskedId(person.user_id)}
                >
                  {person.name}
                </PillOption>
              ))}
            </div>
            {askedStatus && askedStatus.kind !== "available" && (
              <p role="status" className="text-sm text-muted-foreground">
                {asked.name}: {askedStatus.label}. They&apos;ll still see your request.
              </p>
            )}
          </fieldset>

          <div className="grid grid-cols-2 items-start gap-3">
            <div className="space-y-2">
              <Label htmlFor="needed_by">
                Needed by <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input
                {...field("needed_by")}
                type="date"
                min={today}
                value={neededBy}
                onChange={(e) => setNeededBy(e.target.value)}
              />
              {errorText("needed_by")}
            </div>
            <div className="space-y-2">
              <Label htmlFor="needed_time">
                Time <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input id="needed_time" type="time" value={neededTime} onChange={(e) => setNeededTime(e.target.value)} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">
              Notes <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="notes"
              placeholder="e.g. 2 litres, the blue packet"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <Button type="submit" size="lg" className="w-full">
            {busy ? "Asking…" : "Ask"}
          </Button>
        </fieldset>
      </form>
    </>
  );
}
