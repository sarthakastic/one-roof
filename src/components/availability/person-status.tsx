import { describePerson, type PersonAvailability } from "@/lib/availability";
import { cn } from "@/lib/utils";

const DOTS = { available: "bg-emerald-500", busy: "bg-amber-500", dnd: "bg-red-500", away: "bg-sky-500" };

/** Someone's status in words, with a colored dot. Nothing when they haven't said. */
export function PersonStatus({ person, today, named }: { person: PersonAvailability; today: string; named?: string }) {
  const status = describePerson(person, today);
  if (!status) return null;
  return (
    <span className="flex items-baseline gap-2 text-sm">
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", DOTS[status.kind])} />
      <span className="min-w-0 break-words">
        {named && <span className="font-medium">{named}: </span>}
        {status.label}
        {status.message && <span className="text-muted-foreground"> · {status.message}</span>}
      </span>
    </span>
  );
}
