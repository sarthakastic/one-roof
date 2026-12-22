"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { AuthShell } from "@/components/auth/auth-shell";
import { ME_KEY } from "@/components/auth/use-me";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorMessage, updateMe } from "@/lib/api";
import { currentNextPath } from "@/lib/next-path";

export default function ProfileOnboardingPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const trimmed = name.trim();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      queryClient.setQueryData(ME_KEY, await updateMe({ name: trimmed }));
      router.replace(currentNextPath());
      router.refresh();
    } catch (err) {
      setBusy(false);
      toast.error(errorMessage(err));
    }
  }

  return (
    <AuthShell title="What should flatmates call you?" description="This is how you'll appear in your flat.">
      <form className="space-y-4" onSubmit={save}>
        <div className="space-y-2">
          <Label htmlFor="name">Your name</Label>
          <Input
            id="name"
            autoComplete="given-name"
            placeholder="e.g. Sarthak"
            maxLength={50}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={busy}
            autoFocus
          />
        </div>
        <Button type="submit" className="w-full" disabled={busy || !trimmed}>
          {busy ? "Saving…" : "Continue"}
        </Button>
      </form>
    </AuthShell>
  );
}
