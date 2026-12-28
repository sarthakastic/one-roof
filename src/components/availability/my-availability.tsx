"use client";

import { Plane } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { PillOption } from "@/components/chores/pill-option";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { awayNow, STATUSES, type PresenceStatus } from "@/lib/availability";
import { describeDates } from "@/lib/chores";
import { cn } from "@/lib/utils";

import { PersonStatus } from "./person-status";
import { useAvailability, useEndAway, useSetPresence } from "./queries";

const HOUR = 3_600_000;
const DURATIONS = {
  hour: { label: "1 hour", until: () => new Date(Date.now() + HOUR) },
  hours: { label: "3 hours", until: () => new Date(Date.now() + 3 * HOUR) },
  day: { label: "Rest of today", until: () => new Date(new Date().setHours(23, 59, 59, 0)) },
  open: { label: "Until I change it", until: () => null },
};

/** The reader's own status and trips, with ways to change them. */
export function MyAvailability({ flatId, myId }: { flatId: string; myId: string }) {
  const { data } = useAvailability(flatId);
  const endAway = useEndAway(flatId);
  const [editing, setEditing] = useState(false);
  const me = data?.people.find((p) => p.user_id === myId);
  if (!data || !me) return null;
  const current = awayNow(me, data.today);

  return (
    <section aria-labelledby="my-status" className="space-y-4 rounded-xl border p-4">
      <div className="space-y-1">
        <h2 id="my-status" className="font-medium">
          Your status
        </h2>
        {current || me.status ? (
          <PersonStatus person={me} today={data.today} />
        ) : (
          <p className="text-sm text-muted-foreground">Let your flatmates know if you&apos;re around.</p>
        )}
      </div>

      {me.away.length > 0 && (
        <ul aria-label="Your trips" className="divide-y rounded-lg border">
          {me.away.map((trip) => (
            <li key={trip.id} className="flex items-center gap-3 py-1 pr-1 pl-3 text-sm">
              <span className="min-w-0 flex-1 break-words">
                Away {describeDates(trip)}
                {trip.note && <span className="text-muted-foreground"> · {trip.note}</span>}
              </span>
              <Button
                variant="ghost"
                disabled={endAway.isPending}
                aria-label={`${trip === current ? "I'm back" : "Cancel"}: away ${describeDates(trip)}`}
                onClick={() => endAway.mutate(trip.id)}
                className="h-11 md:h-9"
              >
                {trip === current ? "I'm back" : "Cancel"}
              </Button>
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <StatusForm flatId={flatId} initial={me.status} initialMessage={me.message} onClose={() => setEditing(false)} />
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setEditing(true)} className="h-11 md:h-9">
            {me.status ? "Change status" : "Set a status"}
          </Button>
          <Link href={`/w/${flatId}/away`} className={cn(buttonVariants({ variant: "outline" }), "h-11 md:h-9")}>
            <Plane aria-hidden /> I&apos;m going away
          </Link>
        </div>
      )}
    </section>
  );
}

type FormProps = {
  flatId: string;
  initial: PresenceStatus | null;
  initialMessage: string | null;
  onClose: () => void;
};

function StatusForm({ flatId, initial, initialMessage, onClose }: FormProps) {
  const save = useSetPresence(flatId);
  const [status, setStatus] = useState<PresenceStatus>(initial ?? "busy");
  const [message, setMessage] = useState(initialMessage ?? "");
  const [duration, setDuration] = useState<keyof typeof DURATIONS>("hours");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const until = DURATIONS[duration].until();
    save.mutate(
      { status, message: message.trim() || null, until: until?.toISOString() ?? null },
      { onSuccess: onClose },
    );
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={save.isPending} className="space-y-4">
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Right now I&apos;m</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(STATUSES) as PresenceStatus[]).map((value) => (
              <PillOption key={value} type="radio" name="status" checked={status === value} onChange={() => setStatus(value)}>
                {STATUSES[value]}
              </PillOption>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">For how long?</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(DURATIONS) as (keyof typeof DURATIONS)[]).map((value) => (
              <PillOption
                key={value}
                type="radio"
                name="duration"
                checked={duration === value}
                onChange={() => setDuration(value)}
              >
                {DURATIONS[value].label}
              </PillOption>
            ))}
          </div>
        </fieldset>
        <div className="space-y-2">
          <Label htmlFor="message">
            Message <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="message"
            placeholder="e.g. Interview at 8, please keep it quiet"
            maxLength={100}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" className="h-11 md:h-9">
            {save.isPending ? "Saving…" : "Save"}
          </Button>
          <Button variant="ghost" onClick={onClose} className="h-11 md:h-9">
            Cancel
          </Button>
          {initial && (
            <Button
              variant="ghost"
              onClick={() => save.mutate({ status: null, message: null, until: null }, { onSuccess: onClose })}
              className="h-11 md:h-9"
            >
              Clear status
            </Button>
          )}
        </div>
      </fieldset>
    </form>
  );
}
