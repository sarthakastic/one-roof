"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { PillOption } from "@/components/chores/pill-option";
import { LoadError } from "@/components/layout/states";
import { Button } from "@/components/ui/button";
import { useMembers } from "@/components/workspaces/queries";
import {
  addDays,
  addMonths,
  isDate,
  itemsByDate,
  KINDS,
  weeksAround,
  type CalendarView,
  type Filters,
  type Kind,
} from "@/lib/calendar";
import { describeDates, showDate } from "@/lib/chores";
import { cn } from "@/lib/utils";

import { CalendarGrid } from "./calendar-grid";
import { DayList } from "./day-list";
import { KIND_DOTS } from "./kind-styles";
import { useCalendar } from "./queries";

const VIEWS: Record<CalendarView, string> = { month: "Month", week: "Week" };
const phoneToday = () => new Date().toLocaleDateString("en-CA");

export function CalendarScreen({ flatId, myId }: { flatId: string; myId: string }) {
  const params = useSearchParams();
  const [chosen, setChosen] = useState(() => {
    const date = params.get("date");
    return isDate(date) ? date : null;
  });
  const [view, setView] = useState<CalendarView>(params.get("view") === "week" ? "week" : "month");
  const [filters, setFilters] = useState<Filters>({ hidden: [], personId: null });
  const { data: members } = useMembers(flatId);

  const [fallback] = useState(phoneToday);
  const date = chosen ?? fallback;
  const weeks = weeksAround(date, view);
  const days = weeks.flat();
  const [first, last] = [days[0], days.at(-1)!];
  const { data, error, isPlaceholderData, refetch } = useCalendar(flatId, first, last);
  const today = data?.today ?? fallback;
  const loading = !data || isPlaceholderData;
  const items = data ? itemsByDate(data, days, filters, flatId, myId) : new Map();
  const label =
    view === "week"
      ? describeDates({ starts_on: first, ends_on: last })
      : showDate(date, { month: "long", year: "numeric" });

  /** Kept in the address, so coming back from an item returns to the same day. */
  function go(nextDate: string, nextView = view) {
    setChosen(nextDate);
    setView(nextView);
    window.history.replaceState(null, "", `?date=${nextDate}${nextView === "week" ? "&view=week" : ""}`);
  }
  const step = (by: number) => go(view === "week" ? addDays(date, 7 * by) : addMonths(date, by));

  function toggleKind(kind: Kind) {
    const { hidden } = filters;
    setFilters({ ...filters, hidden: hidden.includes(kind) ? hidden.filter((k) => k !== kind) : [...hidden, kind] });
  }

  return (
    <div data-wide className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full items-center gap-1 sm:w-auto">
          <h2 aria-live="polite" className="min-w-44 flex-1 text-lg font-medium">
            {label}
          </h2>
          <Button variant="ghost" onClick={() => step(-1)} aria-label={`Previous ${view}`} className="size-11 md:size-9">
            <ChevronLeft aria-hidden />
          </Button>
          <Button variant="ghost" onClick={() => step(1)} aria-label={`Next ${view}`} className="size-11 md:size-9">
            <ChevronRight aria-hidden />
          </Button>
          <Button variant="outline" onClick={() => go(today)} className="h-11 md:h-9">
            Today
          </Button>
        </div>
        <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only md:not-sr-only">Whose</span>
            <select
              value={filters.personId ?? ""}
              onChange={(e) => setFilters({ ...filters, personId: e.target.value || null })}
              className="h-11 rounded-lg border bg-background px-2 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:h-9 md:text-sm"
            >
              <option value="">Everyone</option>
              <option value={myId}>Just mine</option>
              {members
                ?.filter((m) => m.user_id !== myId)
                .map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.name}
                  </option>
                ))}
            </select>
          </label>
          <fieldset className="flex gap-2">
            <legend className="sr-only">Show</legend>
            {(Object.keys(VIEWS) as CalendarView[]).map((value) => (
              <PillOption key={value} type="radio" name="view" checked={view === value} onChange={() => go(date, value)}>
                {VIEWS[value]}
              </PillOption>
            ))}
          </fieldset>
        </div>
      </div>

      <fieldset className="flex flex-wrap gap-x-2.5 md:gap-x-4">
        <legend className="sr-only">What to show</legend>
        {(Object.keys(KINDS) as Kind[]).map((kind) => (
          <label key={kind} className="flex min-h-11 cursor-pointer items-center gap-1.5 text-sm md:min-h-9">
            <input
              type="checkbox"
              checked={!filters.hidden.includes(kind)}
              onChange={() => toggleKind(kind)}
              className="size-4 accent-primary"
            />
            <span aria-hidden className={cn("size-2 rounded-full", KIND_DOTS[kind])} />
            {KINDS[kind]}
          </label>
        ))}
      </fieldset>

      {error && loading ? (
        <LoadError error={error} onRetry={() => refetch()} />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_18rem]">
          <CalendarGrid
            weeks={weeks}
            view={view}
            label={label}
            selected={date}
            today={today}
            busy={loading}
            items={items}
            onSelect={(next) => go(next)}
          />
          <DayList
            flatId={flatId}
            date={date}
            today={today}
            items={items.get(date) ?? []}
            loading={loading}
            filtered={filters.hidden.length > 0 || filters.personId !== null}
          />
        </div>
      )}
    </div>
  );
}
