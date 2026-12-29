"use client";

import { useState } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleButton } from "@/components/auth/google-button";
import { WhatsAppLogin } from "@/components/auth/whatsapp-login";
import { DemoButton } from "@/components/demo/demo-button";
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
          <DemoButton className="mt-3 w-full" />
          {showWhatsApp && (
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or use WhatsApp
              <span className="h-px flex-1 bg-border" />
            </div>
          )}
        </>
      )}
      {showWhatsApp && <WhatsAppLogin onStepChange={(step) => setEnteringCode(step === "code")} />}
    </AuthShell>
  );
}
