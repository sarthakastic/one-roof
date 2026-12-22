"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useMe } from "@/components/auth/use-me";
import { LoadError, LoadingRows } from "@/components/layout/states";
import { useWorkspaces } from "@/components/workspaces/queries";
import { getLastFlat } from "@/lib/last-flat";

/** Sends people to the right place: their last flat, their flats list, or creating one. */
export default function StartPage() {
  const router = useRouter();
  const { me } = useMe();
  const { data, error, refetch } = useWorkspaces();

  useEffect(() => {
    if (!me || !data) return;
    const lastId = getLastFlat();
    const flat = data.current.find((w) => w.id === lastId) ?? data.current[0];
    if (flat) router.replace(`/w/${flat.id}`);
    else if (data.past.some((w) => !w.hidden)) router.replace("/flats");
    else router.replace("/onboarding/flat");
  }, [me, data, router]);

  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      {error && !data ? <LoadError error={error} onRetry={() => refetch()} /> : <LoadingRows />}
    </main>
  );
}
