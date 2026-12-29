"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { useAvailability } from "@/components/availability/queries";
import { DraftNotice } from "@/components/quick-add/draft-notice";
import { FormKindSwitch } from "@/components/quick-add/form-kind-switch";
import { useDraft } from "@/components/quick-add/use-draft";
import { isDate } from "@/lib/calendar";

import { EventForm } from "./event-form";
import { useSaveEvent } from "./queries";

export function NewEvent({ flatId }: { flatId: string }) {
  const router = useRouter();
  const asked = useSearchParams().get("date");
  const date = isDate(asked) ? asked : undefined;
  const { data: availability } = useAvailability(flatId);
  const draft = useDraft(flatId, "event");
  const save = useSaveEvent(flatId);
  const calendar = (day?: string) => `/w/${flatId}/calendar${day ? `?date=${day}` : ""}`;

  return (
    <>
      <Link href={calendar(date)} className="inline-flex min-h-10 items-center text-sm text-muted-foreground hover:underline">
        ← Calendar
      </Link>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Add an event</h1>
        <p className="text-sm text-muted-foreground">Your flatmates will be told about it.</p>
      </header>
      <DraftNotice draft={draft} />
      <EventForm
        initial={draft && { title: draft.title, date: draft.date ?? "", time: draft.time, notes: draft.notes }}
        initialDate={date}
        today={availability?.today ?? null}
        submitLabel="Add event"
        busy={save.isPending || save.isSuccess}
        top={(values) => (
          <FormKindSwitch
            flatId={flatId}
            kind="event"
            today={availability?.today ?? null}
            values={{ ...values, date: values.date || null }}
            draft={draft}
          />
        )}
        onSubmit={(data) =>
          save.mutate(data, {
            onSuccess: (event) => {
              toast.success("Event added");
              router.replace(calendar(event.date));
            },
          })
        }
      />
    </>
  );
}
