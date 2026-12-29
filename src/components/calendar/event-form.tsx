"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EventInput } from "@/lib/calendar";

type Props = {
  initial?: EventInput;
  initialDate?: string;
  /** Null while it isn't known; the server checks the date as well. */
  today: string | null;
  submitLabel: string;
  busy: boolean;
  onSubmit: (data: EventInput) => void;
  /** Shown above the fields, with what they say right now. */
  top?: (data: EventInput) => React.ReactNode;
};

export function EventForm({ initial, initialDate = "", today, submitLabel, busy, onSubmit, top }: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [date, setDate] = useState(initial?.date ?? initialDate);
  const [time, setTime] = useState(initial?.time?.slice(0, 5) ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [errors, setErrors] = useState<{ title?: string; date?: string }>({});

  const data: EventInput = { title: title.trim(), date, time: time || null, notes: notes.trim() || null };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const found: typeof errors = {};
    if (!title.trim()) found.title = "Say what's happening";
    if (!date) found.date = "Pick a date";
    // A past event can still have its title or notes fixed.
    else if (today && date < today && date !== initial?.date) found.date = "Pick today or a later date";
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) document.getElementById(firstInvalid)?.focus();
    else onSubmit(data);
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
  const optional = <span className="font-normal text-muted-foreground">(optional)</span>;

  return (
    <form onSubmit={submit} noValidate>
      <fieldset disabled={busy} className="space-y-6">
        {top?.(data)}
        <div className="space-y-2">
          <Label htmlFor="title">What&apos;s happening?</Label>
          <Input
            {...field("title")}
            placeholder="e.g. Friends over, plumber visit"
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          {errorText("title")}
        </div>
        <div className="grid grid-cols-2 items-start gap-3">
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              {...field("date")}
              type="date"
              min={today ?? undefined}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            {errorText("date")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="time">Time {optional}</Label>
            <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="notes">Notes {optional}</Label>
          <Input
            id="notes"
            placeholder="e.g. About 8 people, done by midnight"
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <Button type="submit" size="lg" className="w-full">
          {busy ? "Saving…" : submitLabel}
        </Button>
      </fieldset>
    </form>
  );
}
