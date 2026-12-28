"use client";

import { MessageCircle } from "lucide-react";
import { useState } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleButton } from "@/components/auth/google-button";
import { WhatsAppLogin } from "@/components/auth/whatsapp-login";
import { googleErrorMessage, logInWithGoogle } from "@/lib/google-auth";
import { currentNextPath } from "@/lib/next-path";

type Props = {
  /** Why the last Google login failed, from the page address. */
  error?: string;
  showWhatsApp: boolean;
};

export function LoginForm({ error, showWhatsApp }: Props) {
  const [enteringCode, setEnteringCode] = useState(false);
  const message = googleErrorMessage(error);

  return (
    <AuthShell
      title={enteringCode ? "Enter your code" : "Log in to One Roof"}
      description={enteringCode ? undefined : "New here? Logging in creates your account."}
    >
      {!enteringCode && (
        <>
          {message && (
            <p role="alert" className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {message}
            </p>
          )}
          <GoogleButton className="w-full" start={() => logInWithGoogle(currentNextPath())}>
            Continue with Google
          </GoogleButton>
          {showWhatsApp && (
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or use WhatsApp
              <span className="h-px flex-1 bg-border" />
            </div>
          )}
        </>
      )}
      {showWhatsApp ? (
        <WhatsAppLogin onStepChange={(step) => setEnteringCode(step === "code")} />
      ) : (
        <p className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2.5 text-center text-sm text-muted-foreground">
          <MessageCircle aria-hidden className="size-4 shrink-0" />
          WhatsApp login and WhatsApp bot coming soon
        </p>
      )}
    </AuthShell>
  );
}
