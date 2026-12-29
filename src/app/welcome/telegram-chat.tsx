import { Check, Mic, Play } from "lucide-react";

import { Logo } from "@/components/art/logo";
import { cn } from "@/lib/utils";

// How tall each line of the sound is, as a percentage.
const SOUND = [30, 55, 80, 45, 100, 70, 35, 60, 90, 50, 75, 40, 65, 95, 55, 30, 70, 45, 25];

/** A drawing of a chat with the bot. The words are the ones it really uses, for a made-up flat. */
export function TelegramChat() {
  return (
    <div
      role="img"
      aria-label="A Telegram chat with the One Roof bot. It says Asha asked for milk, with Accept and Decline buttons. A voice note, “bartan ho gaye”, becomes a card to approve, and then it's saved."
      className="mx-auto w-full max-w-sm overflow-hidden rounded-3xl border bg-background text-left text-sm shadow-xl"
    >
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <span className="grid size-9 place-items-center rounded-full border">
          <Logo />
        </span>
        <span>
          <span className="block font-semibold">One Roof</span>
          <span className="block text-xs text-muted-foreground">bot</span>
        </span>
      </div>
      <div className="space-y-3 bg-muted/50 p-4">
        <Bubble buttons={["Accept", "Decline"]}>
          <span className="block font-medium">Sunrise 402</span>
          Asha asked you: “Get milk”
        </Bubble>
        <Bubble mine>
          <span className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-foreground text-primary">
              <Play className="size-4 fill-current" />
            </span>
            <span className="flex h-7 items-center gap-0.5">
              {SOUND.map((height, i) => (
                <span key={i} style={{ height: `${height}%` }} className="w-0.5 rounded-full bg-current" />
              ))}
            </span>
            <span className="flex items-center gap-1 text-xs tabular-nums">
              <Mic className="size-3" /> 0:03
            </span>
          </span>
        </Bubble>
        <Bubble buttons={["Approve", "No"]}>
          <span className="block">You said: “bartan ho gaye”</span>
          <span className="mt-2 block">• Wash the dishes (today): mark as done</span>
        </Bubble>
        <Bubble>
          <span className="flex items-center gap-1.5 font-medium">
            <Check className="size-4" /> Saved.
          </span>
        </Bubble>
      </div>
    </div>
  );
}

function Bubble({ mine, buttons, children }: { mine?: boolean; buttons?: string[]; children: React.ReactNode }) {
  return (
    <div className={cn("w-fit max-w-[88%] space-y-1", mine && "ml-auto")}>
      <div
        className={cn(
          "rounded-2xl px-3.5 py-2.5",
          mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm border bg-background",
        )}
      >
        {children}
      </div>
      {buttons && (
        <div className="grid grid-cols-2 gap-1">
          {buttons.map((label) => (
            <span key={label} className="rounded-lg border bg-background py-2 text-center font-medium">
              {label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
