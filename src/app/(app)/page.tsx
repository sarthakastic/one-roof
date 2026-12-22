"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useMe } from "@/components/auth/use-me";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIndianPhone } from "@/lib/phone";
import { createClient } from "@/lib/supabase/client";

export default function HomePage() {
  const router = useRouter();
  const { me, error } = useMe();

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (error) return <p className="p-6 text-sm text-destructive">{error}</p>;
  if (!me) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>;

  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Hi {me.name} 👋</h1>
      <Card>
        <CardHeader>
          <CardTitle>You&apos;re signed in</CardTitle>
          <CardDescription>Your flat dashboard is coming next.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <p>
            <span className="text-muted-foreground">WhatsApp:</span> {formatIndianPhone(me.phone)}{" "}
            {me.whatsapp.verified_at && <span className="text-emerald-600">✓ verified</span>}
          </p>
        </CardContent>
      </Card>
      <div className="flex gap-2">
        <Link href="/settings" className={buttonVariants({ variant: "outline" })}>
          Settings
        </Link>
        <Button variant="ghost" onClick={signOut}>
          Sign out
        </Button>
      </div>
    </main>
  );
}
