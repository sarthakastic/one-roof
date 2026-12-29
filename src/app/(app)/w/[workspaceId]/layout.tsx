"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";

import { useMe } from "@/components/auth/use-me";
import { DemoBar } from "@/components/demo/demo-bar";
import { AccountLink } from "@/components/layout/account-link";
import { FlatNav } from "@/components/layout/flat-nav";
import { FlatSwitcher } from "@/components/layout/flat-switcher";
import { PageShell } from "@/components/layout/page-shell";
import { LoadError, LoadingRows } from "@/components/layout/states";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { useRefreshOnNews } from "@/components/notifications/queries";
import { buttonVariants } from "@/components/ui/button";
import { useWorkspace } from "@/components/workspaces/queries";
import { ApiError } from "@/lib/api";
import { setLastFlat } from "@/lib/last-flat";
import { cn } from "@/lib/utils";

export default function FlatLayout({ children }: { children: React.ReactNode }) {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  useRefreshOnNews(workspaceId);
  useMe(); // people without a name go to profile setup first
  const { data: flat, error, refetch } = useWorkspace(workspaceId);
  const status = error instanceof ApiError ? error.status : null;
  const flatId = flat?.id;

  useEffect(() => {
    if (flatId) setLastFlat(flatId);
  }, [flatId]);

  // Checked before the data: someone removed while the app is open still has it cached.
  if (status === 403) {
    return (
      <PageShell title="You're no longer in this flat" description="You can still see its history up to when you left.">
        <Link href={`/past/${workspaceId}`} className={cn(buttonVariants())}>
          View history
        </Link>
      </PageShell>
    );
  }
  if (status === 404 || status === 422) {
    return (
      <PageShell title="Flat not found" description="The link may be wrong, or you may not have access.">
        <Link href="/flats" className={cn(buttonVariants())}>
          Go to your flats
        </Link>
      </PageShell>
    );
  }
  if (!flat) {
    return (
      <main className="mx-auto max-w-lg px-4 py-8">
        {error ? <LoadError error={error} onRetry={() => refetch()} /> : <LoadingRows />}
      </main>
    );
  }

  const topBar = (
    <div className="flex items-center gap-1">
      <div className="min-w-0 flex-1">
        <FlatSwitcher current={flat} />
      </div>
      <NotificationBell flatId={workspaceId} />
      <AccountLink flatId={workspaceId} />
    </div>
  );

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[17rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh space-y-4 border-r p-3 md:block">
        {topBar}
        <FlatNav workspaceId={workspaceId} variant="sidebar" />
      </aside>
      <header className="sticky top-0 z-10 border-b bg-background px-2 py-1 md:hidden">
        {topBar}
      </header>
      <main className="mx-auto w-full max-w-2xl space-y-6 has-data-wide:max-w-6xl px-4 pt-6 pb-24 md:px-8 md:py-10">
        <DemoBar />
        {children}
      </main>
      <div className="fixed inset-x-0 bottom-0 z-10 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
        <FlatNav workspaceId={workspaceId} variant="bar" />
      </div>
    </div>
  );
}
