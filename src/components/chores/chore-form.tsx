"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  describePeople,
  describeRepeat,
  FREQUENCIES,
  WEEKDAYS,
  weekdayOf,
  type ChoreInput,
  type PersonRef,
  type Repeat,
} from "@/lib/chores";

import { PillOption } from "./pill-option";

type Props = {
  initial?: ChoreInput;
  flatmates: PersonRef[];
  today: string;
  submitLabel: string;
  busy: boolean;
  onSubmit: (data: ChoreInput) => void;
  /** Shown above the fields, with what they say right now. */
  top?: (data: ChoreInput) => React.ReactNode;
};

type Errors = Partial<Record<"title" | "interval" | "weekdays" | "start_date", string>>;

const UNITS = { daily: "days", weekly: "weeks", monthly: "months" };

export function ChoreForm({ initial, flatmates, today, submitLabel, busy, onSubmit, top }: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [once, setOnce] = useState(initial?.repeat === "once");
  // Kept while "One time" is chosen, so switching back doesn't lose it.
  const [frequency, setFrequency] = useState<Exclude<Repeat, "once">>(
    initial && initial.repeat !== "once" ? initial.repeat : "weekly",
  );
  const [interval, setEvery] = useState(String(initial?.interval ?? 1));
  const [start, setStart] = useState(initial?.start_date ?? today);
  const [weekdays, setWeekdays] = useState(
    initial?.weekdays.length ? initial.weekdays : [weekdayOf(initial?.start_date ?? today)],
  );
  const [people, setPeople] = useState(initial?.people ?? []);
  const [errors, setErrors] = useState<Errors>({});

  const repeat = once ? "once" : frequency;
  const data: ChoreInput = {
    title: title.trim(),
    notes: notes.trim() || null,
    repeat,
    interval: once ? 1 : Number(interval),
    weekdays: repeat === "weekly" ? [...weekdays].sort((a, b) => a - b) : [],
    start_date: start,
    people: once ? people.slice(0, 1) : people,
  };
  const intervalOk = Number.isInteger(data.interval) && data.interval >= 1 && data.interval <= 30;
  const names = data.people.map((id) => flatmates.find((p) => p.user_id === id)?.name ?? "Someone");

  function togglePerson(id: string) {
    if (data.people.includes(id)) setPeople(data.people.filter((p) => p !== id));
    else setPeople(once ? [id] : [...data.people, id]);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const found: Errors = {};
    if (!data.title) found.title = "Give the chore a name";
    if (!intervalOk) found.interval = "Enter a number from 1 to 30";
    if (repeat === "weekly" && !weekdays.length) found.weekdays = "Pick at least one day";
    if (!start) found.start_date = "Pick a date";
    else if (start < today && start !== initial?.start_date) found.start_date = "Pick today or a later date";
    setErrors(found);

    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) document.getElementById(firstInvalid)?.focus();
    else onSubmit(data);
  }

  const field = (id: keyof Errors) => ({
    id,
    "aria-invalid": !!errors[id],
    "aria-describedby": errors[id] ? `${id}-error` : undefined,
  });
  const error = (id: keyof Errors) =>
    errors[id] && (
      <p id={`${id}-error`} className="text-sm text-destructive">
        {errors[id]}
      </p>
    );

  return (
    <form onSubmit={submit} noValidate>
      <fieldset disabled={busy} className="space-y-6">
        {top?.(data)}
        <div className="space-y-2">
          <Label htmlFor="title">What needs doing?</Label>
          <Input
            {...field("title")}
            placeholder="e.g. Clean the kitchen"
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          {error("title")}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Does it repeat?</legend>
          <div className="flex flex-wrap gap-2">
            <PillOption type="radio" name="repeats" checked={once} onChange={() => setOnce(true)}>
              One time
            </PillOption>
            <PillOption type="radio" name="repeats" checked={!once} onChange={() => setOnce(false)}>
              Repeats
            </PillOption>
          </div>
        </fieldset>

        {!once && (
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">How often?</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(FREQUENCIES) as (keyof typeof FREQUENCIES)[]).map((value) => (
                <PillOption
                  key={value}
                  type="radio"
                  name="frequency"
                  checked={frequency === value}
                  onChange={() => setFrequency(value)}
                >
                  {FREQUENCIES[value]}
                </PillOption>
              ))}
            </div>
          </fieldset>
        )}

        {repeat === "weekly" && (
          <fieldset
            id="weekdays"
            tabIndex={-1}
            aria-describedby={errors.weekdays ? "weekdays-error" : undefined}
            className="space-y-2 outline-none"
          >
            <legend className="text-sm font-medium">On which days?</legend>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((label, day) => (
                <PillOption
                  key={label}
                  type="checkbox"
                  checked={weekdays.includes(day)}
                  onChange={() =>
                    setWeekdays(weekdays.includes(day) ? weekdays.filter((d) => d !== day) : [...weekdays, day])
                  }
                >
                  {label}
                </PillOption>
              ))}
            </div>
            {error("weekdays")}
          </fieldset>
        )}

        <div className="grid grid-cols-2 items-start gap-3">
          {!once && (
            <div className="space-y-2">
              <Label htmlFor="interval">Repeat every</Label>
              <div className="flex items-center gap-2">
                <Input
                  {...field("interval")}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={30}
                  value={interval}
                  onChange={(e) => setEvery(e.target.value)}
                />
                <span className="text-sm text-muted-foreground">
                  {interval === "1" ? UNITS[frequency].slice(0, -1) : UNITS[frequency]}
                </span>
              </div>
              {error("interval")}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="start_date">{once ? "Due on" : "Starting"}</Label>
            <Input
              {...field("start_date")}
              type="date"
              min={initial && initial.start_date < today ? initial.start_date : today}
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
            {error("start_date")}
          </div>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Who does it?</legend>
          <p className="text-sm text-muted-foreground">
            {once ? "Pick one person, or leave it for anyone to take." : "Pick people in the order they should take turns, or leave it for anyone to take."}
          </p>
          <div className="flex flex-wrap gap-2">
            <PillOption type="checkbox" checked={data.people.length === 0} onChange={() => setPeople([])}>
              Unassigned
            </PillOption>
            {flatmates.map((person) => {
              const position = data.people.indexOf(person.user_id);
              return (
                <PillOption
                  key={person.user_id}
                  type="checkbox"
                  checked={position >= 0}
                  onChange={() => togglePerson(person.user_id)}
                >
                  {position >= 0 && data.people.length > 1 && <span aria-hidden>{position + 1}.</span>}
                  {person.name}
                </PillOption>
              );
            })}
          </div>
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor="notes">
            Notes <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="notes"
            placeholder="e.g. Use the green sponge"
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {start && intervalOk && (repeat !== "weekly" || weekdays.length > 0) && (
          <p role="status" className="rounded-xl bg-muted p-4 text-sm">
            <span className="block font-medium">{describeRepeat(data)}</span>
            {describePeople(names)}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full">
          {busy ? "Saving…" : submitLabel}
        </Button>
      </fieldset>
    </form>
  );
}
