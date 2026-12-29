import { CalendarPlus, Handshake, ListChecks, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SWITCH_KINDS, type SwitchKind } from "@/lib/switch-kind";

const KINDS = {
  chore: { icon: ListChecks, label: "Chore" },
  favor: { icon: Handshake, label: "Favor" },
  event: { icon: CalendarPlus, label: "Event" },
};

type Props = {
  kind: SwitchKind;
  disabled?: boolean;
  /** The one it's changing to right now. */
  changingTo?: SwitchKind | null;
  onSwitch: (to: SwitchKind) => void;
};

/** One tap turns what's filled in into one of the other two. */
export function KindButtons({ kind, disabled, changingTo, onSwitch }: Props) {
  return (
    <div role="group" aria-label={`Not ${kind === "event" ? "an" : "a"} ${kind}?`} className="flex flex-wrap items-center gap-2">
      <span aria-hidden className="text-sm font-semibold">
        Change to
      </span>
      {SWITCH_KINDS.filter((k) => k !== kind).map((k) => {
        const { icon: Icon, label } = KINDS[k];
        return (
          <Button
            key={k}
            type="button"
            variant="outline"
            disabled={disabled || !!changingTo}
            aria-busy={changingTo === k}
            aria-label={`Make it ${k === "event" ? "an" : "a"} ${k}`}
            onClick={() => onSwitch(k)}
            className="h-11 md:h-9"
          >
            {changingTo === k ? <LoaderCircle aria-hidden className="animate-spin" /> : <Icon aria-hidden />} {label}
          </Button>
        );
      })}
      <span role="status" className="sr-only">
        {changingTo && `Changing to ${changingTo}`}
      </span>
    </div>
  );
}
