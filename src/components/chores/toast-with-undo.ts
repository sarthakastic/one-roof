import { toast } from "sonner";

import { applyChange, undoOf, type PersonRef, type Turn, type TurnChange } from "@/lib/chores";

// Each message gets its own id. Sonner cuts a message short when it reuses a dismissed one's id.
let current: string | number | undefined;

/** Clears the last message: it was replaced, or the change couldn't be saved after all. */
export function dismissUndo() {
  if (current !== undefined) toast.dismiss(current);
  current = undefined;
}

/** Says what just happened to a turn, with a way back when there is one. */
export function toastWithUndo(
  message: string,
  { turn, change, me, onChange }: {
    /** As it was before the change. */
    turn: Turn;
    change: TurnChange;
    me: PersonRef;
    onChange: (turn: Turn, change: TurnChange) => void;
  },
) {
  const undo = undoOf(turn, me.user_id);
  dismissUndo();
  current = toast(message, {
    // At the top it would cover the board headings people drop cards on.
    position: "bottom-center",
    duration: 6000,
    action: undo && { label: "Undo", onClick: () => onChange(applyChange(turn, change, me), undo) },
  });
}
