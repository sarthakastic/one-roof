import { Plus } from "lucide-react";
import Link from "next/link";

import { CalendarDrawing } from "@/components/art/drawings";
import { EmptyState } from "@/components/art/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { addDays, CHORE_DAYS_AHEAD, KINDS, type CalendarItem } from "@/lib/calendar";
import { dueLabel } from "@/lib/chores";
import { cn } from "@/lib/utils";

import { KIND_DOTS } from "./kind-styles";

type Props = { flatId: string; date: string; today: string; items: CalendarItem[]; loading: boolean; filtered: boolean };

/** Everything on the chosen day. */
export function DayList({ flatId, date, today, items, loading, filtered }: Props) {
  return (
    <section aria-labelledby="day" className="space-y-3">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <h2 id="day" aria-live="polite" className="font-medium">
          {dueLabel(date, today)}
        </h2>
        {date >= today && (
          <Link
            href={`/w/${flatId}/calendar/new?date=${date}`}
            className={cn(buttonVariants({ variant: "outline" }), "h-11 md:h-9")}
          >
            <Plus aria-hidden /> Add event
          </Link>
        )}
      </div>
      {loading ? (
        <Skeleton role="status" aria-label="Loading" className="h-14 w-full rounded-xl" />
      ) : items.length === 0 ? (
        <EmptyState art={<CalendarDrawing />} title={filtered ? "Nothing here with these filters." : "Nothing planned."} />
      ) : (
        <ul className="divide-y rounded-xl border">
          {items.map((item) => (
            <DayItem key={item.key} item={item} />
          ))}
        </ul>
      )}
      {date > addDays(today, CHORE_DAYS_AHEAD) && (
        <p className="text-xs text-muted-foreground">Chores show up here about {CHORE_DAYS_AHEAD} days ahead.</p>
      )}
    </section>
  );
}

function DayItem({ item }: { item: CalendarItem }) {
  const content = (
    <>
      <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", KIND_DOTS[item.kind])} />
      <span className="min-w-0">
        <span className={cn("block font-medium break-words", item.done && "text-muted-foreground line-through")}>
          <span className="sr-only">{KINDS[item.kind]}: </span>
          {item.title}
        </span>
        <span className="block text-sm break-words text-muted-foreground">{item.detail}</span>
      </span>
    </>
  );
  return (
    <li>
      {item.href ? (
        <Link
          href={item.href}
          className="flex gap-3 p-4 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        >
          {content}
        </Link>
      ) : (
        <div className="flex gap-3 p-4">{content}</div>
      )}
    </li>
  );
}
