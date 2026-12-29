"use client";

import { useMe } from "@/components/auth/use-me";
import { useSignOut } from "@/components/auth/use-sign-out";
import { Button } from "@/components/ui/button";

/** Shown on every screen of a sample flat. */
export function DemoBar() {
  const { me } = useMe();
  const signOut = useSignOut();
  if (!me?.is_demo) return null;

  return (
    <aside
      aria-label="Demo"
      className="flex items-center justify-between gap-3 rounded-xl bg-primary py-2 pr-2 pl-4 text-sm text-primary-foreground"
    >
      <p>
        <strong className="font-semibold">This is a demo.</strong> It&apos;s a simulation with made-up flatmates, and
        only you can see it. Some features, like Telegram bot support and invites, won&apos;t work until you log in.
      </p>
      <Button variant="secondary" className="h-11 shrink-0 md:h-9" onClick={signOut}>
        Log in
      </Button>
    </aside>
  );
}
