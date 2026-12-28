"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { useAvailability } from "@/components/availability/queries";
import { LoadError, LoadingRows } from "@/components/layout/states";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/workspaces/confirm-dialog";
import { fullDate } from "@/lib/calendar";
import { formatClock } from "@/lib/chores";

import { EventForm } from "./event-form";
import { useCancelEvent, useEvent, useSaveEvent } from "./queries";

export function EventDetails({ flatId, eventId, myId }: { flatId: string; eventId: string; myId: string }) {
  const router = useRouter();
  const { data: event, error, refetch } = useEvent(flatId, eventId);
  const { data: availability } = useAvailability(flatId);
  const save = useSaveEvent(flatId, eventId);
  const cancel = useCancelEvent(flatId);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (error && !event) return <LoadError error={error} onRetry={() => refetch()} />;
  if (!event || cancel.isSuccess) return <LoadingRows />;
  const calendar = `/w/${flatId}/calendar?date=${event.date}`;

  if (editing && event.can_edit) {
    return (
      <>
        <h1 className="text-2xl font-semibold tracking-tight">Edit event</h1>
        <EventForm
          initial={event}
          today={availability?.today ?? null}
          submitLabel="Save changes"
          busy={save.isPending}
          onSubmit={(data) =>
            save.mutate(data, {
              onSuccess: () => {
                toast.success("Changes saved");
                setEditing(false);
              },
            })
          }
        />
        <Button variant="ghost" size="lg" disabled={save.isPending} onClick={() => setEditing(false)} className="w-full">
          Back without saving
        </Button>
      </>
    );
  }

  return (
    <>
      <Link href={calendar} className="inline-flex min-h-10 items-center text-sm text-muted-foreground hover:underline">
        ← Calendar
      </Link>
      <header className="space-y-1">
        {event.cancelled && <p className="text-sm font-medium text-destructive">This event was cancelled</p>}
        <h1 className="text-2xl font-semibold tracking-tight break-words">{event.title}</h1>
        <p>
          {fullDate(event.date)}
          {event.time && `, ${formatClock(event.time)}`}
        </p>
        <p className="text-sm text-muted-foreground">
          Added by {event.created_by.user_id === myId ? "you" : event.created_by.name}
        </p>
      </header>
      {event.notes && <p className="rounded-xl bg-muted p-4 text-sm break-words">{event.notes}</p>}
      {event.can_edit && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="lg" onClick={() => setEditing(true)}>
            Edit
          </Button>
          <Button variant="destructive" size="lg" disabled={cancel.isPending} onClick={() => setConfirming(true)}>
            Cancel event
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        title={`Cancel ${event.title}?`}
        description="It will leave the calendar and your flatmates will be told. The flat's history keeps it."
        confirmLabel="Cancel event"
        cancelLabel="Keep it"
        onConfirm={() =>
          cancel.mutate(eventId, {
            onSuccess: () => {
              toast.success("Event cancelled");
              router.replace(calendar);
            },
          })
        }
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
