"use client";

import Link from "next/link";

import { useMe } from "@/components/auth/use-me";
import { LoadError, LoadingRows } from "@/components/layout/states";
import { PageShell } from "@/components/layout/page-shell";
import { buttonVariants } from "@/components/ui/button";
import { PastFlats } from "@/components/workspaces/past-flats";
import { useWorkspaces } from "@/components/workspaces/queries";
import { cn } from "@/lib/utils";

export default function FlatsPage() {
  const { data, error, refetch } = useWorkspaces();
  const { me } = useMe();

  return (
    <PageShell title="Your flats">
      {error && !data ? (
        <LoadError error={error} onRetry={() => refetch()} />
      ) : !data ? (
        <LoadingRows />
      ) : (
        <>
          {data.current.length > 0 ? (
            <ul className="divide-y rounded-xl border">
              {data.current.map((flat) => (
                <li key={flat.id}>
                  <Link href={`/w/${flat.id}`} className="block p-4 hover:bg-muted">
                    <span className="block font-medium break-words">{flat.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {flat.city} · {flat.member_count} {flat.member_count === 1 ? "person" : "people"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">You don&apos;t live in a flat on One Roof right now.</p>
          )}
          {me && !me.is_demo && (
            <Link href="/onboarding/flat" className={cn(buttonVariants({ variant: "outline" }))}>
              Create a flat
            </Link>
          )}
          <PastFlats />
        </>
      )}
    </PageShell>
  );
}
