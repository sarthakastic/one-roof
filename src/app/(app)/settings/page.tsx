"use client";

import { DeleteAccount } from "@/components/auth/delete-account";
import { GoogleAccount } from "@/components/auth/google-account";
import { useMe } from "@/components/auth/use-me";
import { WhatsAppNumber } from "@/components/auth/whatsapp-number";
import { LegalLinks } from "@/components/legal/legal-links";
import { PageShell } from "@/components/layout/page-shell";
import { TelegramUpdates } from "@/components/telegram/telegram-updates";
import { HiddenFlats } from "@/components/workspaces/hidden-flats";
import { WHATSAPP_LOGIN } from "@/lib/google-auth";

export default function SettingsPage() {
  const { me, setMe, error } = useMe();

  if (error) return <p className="p-6 text-sm text-destructive">{error}</p>;
  if (!me) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>;

  return (
    <PageShell title="Account settings">
      <GoogleAccount me={me} />
      {WHATSAPP_LOGIN && <WhatsAppNumber me={me} setMe={setMe} />}
      <TelegramUpdates />
      <HiddenFlats />
      <DeleteAccount />
      <LegalLinks />
    </PageShell>
  );
}
