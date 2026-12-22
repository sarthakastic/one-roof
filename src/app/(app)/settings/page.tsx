"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { OtpField } from "@/components/auth/otp-field";
import { PhoneField } from "@/components/auth/phone-field";
import { useMe } from "@/components/auth/use-me";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getMe } from "@/lib/api";
import { formatIndianPhone, isValidIndianMobile, toE164 } from "@/lib/phone";
import { createClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const { me, setMe, error } = useMe();
  const [step, setStep] = useState<"idle" | "phone" | "code">("idle");
  const [digits, setDigits] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const supabase = createClient();
  const newPhone = toE164(digits);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    if (me && newPhone === me.phone) {
      toast.error("That's already your number");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ phone: newPhone });
    setBusy(false);
    if (error) return toast.error(error.message);
    setCode("");
    setStep("code");
    toast.success("Code sent on WhatsApp to your new number");
  }

  async function verify(token: string) {
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ phone: newPhone, token, type: "phone_change" });
    if (error) {
      setBusy(false);
      setCode("");
      return toast.error(error.message);
    }
    await supabase.auth.refreshSession();
    setMe(await getMe());
    setBusy(false);
    setStep("idle");
    setDigits("");
    toast.success("WhatsApp number updated");
  }

  if (error) return <p className="p-6 text-sm text-destructive">{error}</p>;
  if (!me) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>;

  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-8">
      <Link href="/" className="text-sm text-muted-foreground hover:underline">
        ← Back
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <Card>
        <CardHeader>
          <CardTitle>WhatsApp number</CardTitle>
          <CardDescription>You log in and get FlatOps updates on this number.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm font-medium">{formatIndianPhone(me.phone)}</p>

          {step === "idle" && (
            <Button variant="outline" onClick={() => setStep("phone")}>
              Change number
            </Button>
          )}

          {step === "phone" && (
            <form className="space-y-3" onSubmit={sendCode}>
              <PhoneField id="new-phone" label="New WhatsApp number" value={digits} onChange={setDigits} disabled={busy} />
              <div className="flex gap-2">
                <Button type="submit" disabled={busy || !isValidIndianMobile(digits)}>
                  {busy ? "Sending…" : "Send code"}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setStep("idle")}>
                  Cancel
                </Button>
              </div>
            </form>
          )}

          {step === "code" && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Enter the code sent to {formatIndianPhone(newPhone)}</p>
              <OtpField value={code} onChange={setCode} onComplete={verify} disabled={busy} />
              <Button variant="ghost" onClick={() => setStep("phone")} disabled={busy}>
                Use a different number
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
