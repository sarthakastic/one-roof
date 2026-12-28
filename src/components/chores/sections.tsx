"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { OverdueGroup, Turn } from "@/lib/chores";
import { cn } from "@/lib/utils";

import { TodayLabel } from "./today-label";

type SectionProps = {
  title: string;
  urgent?: boolean;
  /** How many still have to be done today. */
  count?: number;
  children: React.ReactNode;
};

export function Section({ title, urgent, count, children }: SectionProps) {
  return (
    <section aria-label={title} className="space-y-2">
      <h2 className={cn("text-sm font-medium text-muted-foreground", urgent && "text-destructive")}>
        {count ? <TodayLabel>{`${title} · ${count} to do`}</TodayLabel> : title}
      </h2>
      <ul className="divide-y rounded-xl border">{children}</ul>
    </section>
  );
}

/** Shows the latest missed turn, with earlier ones tucked away. */
export function OverdueRows({ group, title, row }: { group: OverdueGroup; title?: string; row: (turn: Turn) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const count = group.older.length;
  return (
    <>
      {row(group.latest)}
      {open && group.older.map(row)}
      {count > 0 && (
        <li className="px-3 py-1">
          <Button
            variant="ghost"
            size="lg"
            aria-expanded={open}
            aria-label={`${title}: ${open ? "hide" : "show"} ${count} earlier`}
            onClick={() => setOpen(!open)}
          >
            {open ? "Hide earlier" : `${count} earlier missed`}
          </Button>
        </li>
      )}
    </>
  );
}
