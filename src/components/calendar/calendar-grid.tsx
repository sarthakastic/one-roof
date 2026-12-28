"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { dateForKey, fullDate, type CalendarItem, type CalendarView } from "@/lib/calendar";
import { WEEKDAYS } from "@/lib/chores";
import { cn } from "@/lib/utils";

import { KIND_DOTS } from "./kind-styles";

const MAX_CHIPS = 3;

type Props = {
  weeks: string[][];
  view: CalendarView;
  label: string;
  selected: string;
  today: string;
  busy: boolean;
  items: Map<string, CalendarItem[]>;
  onSelect: (date: string) => void;
};

/** Dots on phones, titles on larger screens. Arrow keys, Home, End and Page Up/Down move between days. */
export function CalendarGrid({ weeks, view, label, selected, today, busy, items, onSelect }: Props) {
  const grid = useRef<HTMLDivElement>(null);
  const movedByKey = useRef(false);

  // The day may be in a month that has only just been drawn.
  useEffect(() => {
    if (!movedByKey.current) return;
    movedByKey.current = false;
    grid.current?.querySelector<HTMLElement>(`[data-date="${selected}"]`)?.focus();
  }, [selected]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const next = dateForKey(e.key, selected);
    if (!next) return;
    e.preventDefault();
    if (next === selected) return;
    movedByKey.current = true;
    onSelect(next);
  }

  return (
    <div
      ref={grid}
      role="grid"
      aria-label={label}
      aria-busy={busy}
      onKeyDown={onKeyDown}
      className="overflow-hidden rounded-xl border"
    >
      <div role="row" className="grid grid-cols-7 border-b bg-muted/50 text-center text-xs text-muted-foreground">
        {WEEKDAYS.map((day) => (
          <span key={day} role="columnheader" className="py-2">
            {day}
          </span>
        ))}
      </div>
      {weeks.map((week) => (
        <div key={week[0]} role="row" className="grid grid-cols-7 divide-x border-b last:border-b-0">
          {week.map((date) => {
            const found = items.get(date) ?? [];
            const max = view === "week" ? found.length : MAX_CHIPS;
            const isSelected = date === selected;
            const outside = view === "month" && date.slice(0, 7) !== selected.slice(0, 7);
            return (
              <div
                key={date}
                role="gridcell"
                aria-selected={isSelected}
                className={cn(
                  "relative min-h-13 min-w-0 p-1 hover:bg-muted/60 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-focus-visible:ring-inset",
                  view === "week" ? "md:min-h-80" : "md:min-h-28",
                  outside && "bg-muted/30 text-muted-foreground",
                  isSelected && "bg-muted",
                )}
              >
                {/* Covers the whole cell, so anywhere in it can be tapped. */}
                <button
                  type="button"
                  data-date={date}
                  tabIndex={isSelected ? 0 : -1}
                  aria-current={date === today ? "date" : undefined}
                  aria-label={`${fullDate(date)}, ${countLabel(found.length)}`}
                  onClick={() => onSelect(date)}
                  className="mx-auto flex size-7 items-center justify-center rounded-full text-sm outline-none after:absolute after:inset-0 aria-[current]:bg-primary aria-[current]:font-medium aria-[current]:text-primary-foreground md:mx-0"
                >
                  {Number(date.slice(8))}
                </button>
                <span aria-hidden className="mt-1 flex justify-center gap-0.5 md:hidden">
                  {[...new Set(found.map((item) => item.kind))].map((kind) => (
                    <span key={kind} className={cn("size-1.5 rounded-full", KIND_DOTS[kind])} />
                  ))}
                </span>
                {/* A shortcut for the mouse. The list for the chosen day has the same links for everyone. */}
                <div aria-hidden className="mt-1 hidden space-y-0.5 md:block">
                  {found.slice(0, max).map((item) => (
                    <Chip key={item.key} item={item} />
                  ))}
                  {found.length > max && <p className="px-1 text-xs text-muted-foreground">+{found.length - max} more</p>}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

const countLabel = (count: number) => (count === 0 ? "nothing planned" : `${count} ${count === 1 ? "item" : "items"}`);

function Chip({ item }: { item: CalendarItem }) {
  const content = (
    <>
      <span className={cn("size-1.5 shrink-0 rounded-full", KIND_DOTS[item.kind])} />
      <span className={cn("truncate", item.done && "line-through opacity-60")}>{item.title}</span>
    </>
  );
  const className = "flex items-center gap-1.5 rounded px-1 py-0.5 text-xs";
  if (!item.href) return <span className={className}>{content}</span>;
  return (
    <Link href={item.href} tabIndex={-1} title={`${item.title} · ${item.detail}`} className={cn(className, "relative z-1 hover:bg-background")}>
      {content}
    </Link>
  );
}
