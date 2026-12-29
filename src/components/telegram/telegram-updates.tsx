"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { errorMessage } from "@/lib/api";
import { createTelegramLink, disconnectTelegram, getTelegram } from "@/lib/telegram";

export const TELEGRAM_KEY = ["telegram"];

/** Sends the same news as the bell to the reader's Telegram. Hidden when the server has no bot. */
export function TelegramUpdates() {
  const queryClient = useQueryClient();
  const link = useMutation({
    mutationFn: createTelegramLink,
    onError: (error) => toast.error(errorMessage(error)),
  });
  const { data } = useQuery({
    queryKey: TELEGRAM_KEY,
    queryFn: getTelegram,
    // They press Start in another app, so look until it's done.
    refetchInterval: ({ state }) => (link.data && !state.data?.connected ? 3000 : false),
    refetchOnWindowFocus: true,
  });
  const disconnect = useMutation({
    mutationFn: disconnectTelegram,
    onSuccess: () => {
      link.reset();
      queryClient.setQueryData(TELEGRAM_KEY, { available: true, connected: false });
      toast.success("Telegram disconnected");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  if (!data || (!data.available && !data.connected)) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Telegram</CardTitle>
        <CardDescription>
          {data.connected
            ? "You get your flat news on Telegram. You can also tell the bot things, like “bartan ho gaye”, by text or voice."
            : "Get your flat news on Telegram, and update chores and favors there by button, text or voice note."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {data.connected ? (
          <>
            <p role="status" className="text-sm font-medium">
              Connected
            </p>
            <Button variant="outline" onClick={() => disconnect.mutate()} disabled={disconnect.isPending}>
              {disconnect.isPending ? "Disconnecting…" : "Disconnect"}
            </Button>
          </>
        ) : link.data ? (
          <>
            {/* A link the person taps, because phones block pages that open by themselves. */}
            <a href={link.data.url} target="_blank" rel="noreferrer" className={buttonVariants()}>
              <Send aria-hidden /> Open Telegram
            </a>
            <p role="status" className="text-sm text-muted-foreground">
              Press <strong>Start</strong> in Telegram, then come back here. The link works for 10 minutes.
            </p>
            <Button variant="ghost" onClick={() => link.mutate()} disabled={link.isPending}>
              {link.isPending ? "Getting a new link…" : "Get a new link"}
            </Button>
          </>
        ) : (
          <Button variant="outline" onClick={() => link.mutate()} disabled={link.isPending}>
            <Send aria-hidden /> {link.isPending ? "Connecting…" : "Connect Telegram"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
