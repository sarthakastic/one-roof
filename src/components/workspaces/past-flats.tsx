"use client";

import Link from "next/link";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/lib/history";
import { cn } from "@/lib/utils";
import type { PastWorkspace } from "@/lib/workspaces";

import { useSetHidden, useWorkspaces } from "./queries";

export function leftLabel(flat: Pick<PastWorkspace, "left_at" | "left_reason">) {
  const date = formatDate(flat.left_at);
  return flat.left_reason === "removed" ? `You were removed on ${date}` : `You left on ${date}`;
}

/** Flats the person used to live in. Renders nothing when there are none. */
export function PastFlats() {
  const { data } = useWorkspaces();
  const setHidden = useSetHidden();
  const flats = data?.past.filter((flat) => !flat.hidden) ?? [];
  if (flats.length === 0) return null;

  function hide(flat: PastWorkspace) {
    setHidden.mutate(
      { id: flat.id, hidden: true },
      {
        onSuccess: () =>
          toast(`${flat.name} removed from your dashboard`, {
            description: "You can bring it back from Account settings.",
            action: { label: "Undo", onClick: () => setHidden.mutate({ id: flat.id, hidden: false }) },
          }),
      },
    );
  }

  return (
    <section aria-labelledby="past-flats" className="space-y-3">
      <h2 id="past-flats" className="font-medium">
        Past flats
      </h2>
      <ul className="divide-y rounded-xl border">
        {flats.map((flat) => (
          <li key={flat.id} className="space-y-3 p-4">
            <div>
              <p className="font-medium break-words">{flat.name}</p>
              <p className="text-sm text-muted-foreground">
                {flat.city} · {leftLabel(flat)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/past/${flat.id}`}
                aria-label={`View history of ${flat.name}`}
                className={cn(buttonVariants({ variant: "outline" }))}
              >
                View history
              </Link>
              <Button variant="ghost" onClick={() => hide(flat)} aria-label={`Remove ${flat.name} from dashboard`}>
                Remove from dashboard
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
