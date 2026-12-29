"use client";

import { MyAccount } from "@/components/account/my-account";
import { useMe } from "@/components/auth/use-me";
import { DemoBar } from "@/components/demo/demo-bar";
import { PageShell } from "@/components/layout/page-shell";

/** The same as My account inside a flat, for someone who isn't in one. */
export default function SettingsPage() {
  const { me, setMe, error } = useMe();

  if (error) return <p className="p-6 text-sm text-destructive">{error}</p>;
  if (!me) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>;

  return (
    <PageShell title="My account">
      <DemoBar />
      <MyAccount me={me} setMe={setMe} />
    </PageShell>
  );
}
