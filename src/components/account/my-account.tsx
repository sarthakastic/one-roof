"use client";

import { LogOut, UserRound } from "lucide-react";

import { DeleteAccount } from "@/components/auth/delete-account";
import { GoogleAccount } from "@/components/auth/google-account";
import { useSignOut } from "@/components/auth/use-sign-out";
import { WhatsAppNumber } from "@/components/auth/whatsapp-number";
import { LegalLinks } from "@/components/legal/legal-links";
import { TelegramUpdates } from "@/components/telegram/telegram-updates";
import { Button } from "@/components/ui/button";
import { HiddenFlats } from "@/components/workspaces/hidden-flats";
import type { Me } from "@/lib/api";
import { WHATSAPP_LOGIN } from "@/lib/google-auth";

/** Everything about the person rather than the flat. Shown inside a flat and on its own page. */
export function MyAccount({ me, setMe }: { me: Me; setMe: (me: Me) => void }) {
  const signOut = useSignOut();
  return (
    <>
      <section aria-label="You" className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted">
          <UserRound aria-hidden className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium break-words">{me.name}</p>
          <p className="text-sm text-muted-foreground">{me.is_demo ? "Trying the demo" : "Your flatmates see this name"}</p>
        </div>
        <Button variant="outline" onClick={signOut} className="h-11 md:h-9">
          <LogOut aria-hidden /> {me.is_demo ? "Leave the demo" : "Sign out"}
        </Button>
      </section>
      {me.is_demo ? (
        <p className="text-sm text-muted-foreground">Log in to connect Telegram, invite flatmates and manage your account.</p>
      ) : (
        <>
          <GoogleAccount me={me} />
          {WHATSAPP_LOGIN && <WhatsAppNumber me={me} setMe={setMe} />}
          <TelegramUpdates />
          <HiddenFlats />
          <DeleteAccount />
        </>
      )}
      <LegalLinks />
    </>
  );
}
