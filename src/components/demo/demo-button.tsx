"use client";

import { Play } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { openDemo } from "@/lib/demo";

export function DemoButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false);

  async function open() {
    setBusy(true);
    try {
      // A full page load, so nothing from before is left on screen.
      window.location.assign(await openDemo());
    } catch (error) {
      setBusy(false);
      toast.error(errorMessage(error));
    }
  }

  return (
    <Button type="button" variant="outline" size="lg" className={className} disabled={busy} onClick={open}>
      <Play aria-hidden /> {busy ? "Opening the demo…" : "Try the demo"}
    </Button>
  );
}
