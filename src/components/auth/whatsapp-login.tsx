"use client";

import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { OtpField } from "@/components/auth/otp-field";
import { PhoneField } from "@/components/auth/phone-field";
import { useResendCooldown } from "@/components/auth/use-resend-cooldown";
import { Button } from "@/components/ui/button";
import { getMe } from "@/lib/api";
import { currentNextPath, withNext } from "@/lib/next-path";
import { formatIndianPhone, isValidIndianMobile, toE164 } from "@/lib/phone";
import { createClient } from "@/lib/supabase/client";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** The phone number and code steps. `onStepChange` lets the page hide other logins while a code is entered. */
export function WhatsAppLogin({ onStepChange }: { onStepChange: (step: "phone" | "code") => void }) {
  const router = useRouter();
  const supabase = createClient();
  const turnstile = useRef<TurnstileInstance>(null);
  const cooldown = useResendCooldown();

  const [step, setStepState] = useState<"phone" | "code">("phone");
  const [digits, setDigits] = useState("");
  const [code, setCode] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string>();
  const [busy, setBusy] = useState(false);

  const phone = toE164(digits);
  const setStep = (value: "phone" | "code") => {
    setStepState(value);
    onStepChange(value);
  };
  const captchaReady = !TURNSTILE_SITE_KEY || !!captchaToken;

  async function sendCode() {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      phone,
      options: { captchaToken },
    });
    // Turnstile tokens are single-use.
    setCaptchaToken(undefined);
    turnstile.current?.reset();
    setBusy(false);

    if (error) {
      toast.error(error.message === "Failed to fetch" ? "Can't reach the server. Check your connection." : error.message);
      return;
    }
    setCode("");
    setStep("code");
    cooldown.start();
    toast.success("Code sent on WhatsApp");
  }

  async function verify(token: string) {
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ phone, token, type: "sms" });
    if (error) {
      setBusy(false);
      setCode("");
      toast.error(error.message === "Token has expired or is invalid" ? "That code is wrong or expired" : error.message);
      return;
    }
    try {
      const me = await getMe();
      const next = currentNextPath();
      router.replace(me.needs_profile ? withNext("/onboarding/profile", next) : next);
      router.refresh();
    } catch {
      setBusy(false);
      toast.error("Signed in, but couldn't reach One Roof. Please try again.");
    }
  }

  return (
    <>
      {step === "phone" ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            sendCode();
          }}
        >
          <PhoneField value={digits} onChange={setDigits} disabled={busy} />
          <Button type="submit" className="w-full" disabled={busy || !isValidIndianMobile(digits) || !captchaReady}>
            {busy ? "Sending…" : "Send code"}
          </Button>
        </form>
      ) : (
        <div className="space-y-5">
          <p className="text-sm text-muted-foreground">
            Enter the code sent on WhatsApp to{" "}
            <span className="font-medium text-foreground">{formatIndianPhone(phone)}</span>
          </p>
          <OtpField value={code} onChange={setCode} onComplete={verify} disabled={busy} />
          <Button className="w-full" disabled={busy || code.length !== 6} onClick={() => verify(code)}>
            {busy ? "Verifying…" : "Verify"}
          </Button>
          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              className="text-muted-foreground underline-offset-4 hover:underline"
              onClick={() => setStep("phone")}
              disabled={busy}
            >
              Change number
            </button>
            <button
              type="button"
              className="font-medium underline-offset-4 hover:underline disabled:text-muted-foreground disabled:no-underline"
              onClick={sendCode}
              disabled={busy || cooldown.remaining > 0 || !captchaReady}
            >
              {cooldown.remaining > 0 ? `Resend in ${cooldown.remaining}s` : "Resend code"}
            </button>
          </div>
        </div>
      )}

      {TURNSTILE_SITE_KEY && (
        <div className="mt-4 flex justify-center">
          <Turnstile
            ref={turnstile}
            siteKey={TURNSTILE_SITE_KEY}
            options={{ size: "flexible", appearance: "interaction-only" }}
            onSuccess={setCaptchaToken}
            onExpire={() => setCaptchaToken(undefined)}
          />
        </div>
      )}
    </>
  );
}
