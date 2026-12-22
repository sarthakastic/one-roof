"use client";

import { Button } from "@/components/ui/button";

import { leftLabel } from "./past-flats";
import { useSetHidden, useWorkspaces } from "./queries";

/** Past flats removed from the dashboard, with a way to bring them back. */
export function HiddenFlats() {
  const { data } = useWorkspaces();
  const setHidden = useSetHidden();
  const flats = data?.past.filter((flat) => flat.hidden) ?? [];
  if (flats.length === 0) return null;

  return (
    <section aria-labelledby="hidden-flats" className="space-y-3">
      <div className="space-y-1">
        <h2 id="hidden-flats" className="font-medium">
          Removed from your dashboard
        </h2>
        <p className="text-sm text-muted-foreground">These flats are hidden, not deleted.</p>
      </div>
      <ul className="divide-y rounded-xl border">
        {flats.map((flat) => (
          <li key={flat.id} className="flex items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-medium break-words">{flat.name}</p>
              <p className="text-sm text-muted-foreground">{leftLabel(flat)}</p>
            </div>
            <Button
              variant="outline"
              aria-label={`Restore ${flat.name}`}
              onClick={() => setHidden.mutate({ id: flat.id, hidden: false })}
            >
              Restore
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
