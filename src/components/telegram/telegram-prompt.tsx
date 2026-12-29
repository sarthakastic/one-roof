"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Send, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { getTelegram } from "@/lib/telegram";
import { hideTelegramPrompt, isTelegramPromptHidden } from "@/lib/telegram-prompt";

import { TELEGRAM_KEY } from "./telegram-updates";

/** Points to the Telegram card in My account, until the reader connects it or closes this. */
export function TelegramPrompt({ flatId }: { flatId: string }) {
  const [hidden, setHidden] = useState(isTelegramPromptHidden);
  const { data } = useQuery({ queryKey: TELEGRAM_KEY, queryFn: getTelegram, enabled: !hidden });
  if (hidden || !data?.available || data.connected) return null;

  return (
    <section aria-label="Telegram" className="flex items-center rounded-xl border pr-2">
      <Link href={`/w/${flatId}/account`} className="flex min-w-0 flex-1 items-center gap-3 rounded-l-xl p-4 hover:bg-muted">
        <Send aria-hidden className="size-5 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Connect Telegram</span>
          <span className="block text-sm text-muted-foreground">
            Get flat news there, and update chores by text or voice note.
          </span>
        </span>
        <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </Link>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Hide this"
        className="ml-1 size-11 shrink-0 md:size-9"
        onClick={() => {
          hideTelegramPrompt();
          setHidden(true);
        }}
      >
        <X aria-hidden />
      </Button>
    </section>
  );
}
