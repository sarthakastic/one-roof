import { Sparkles } from "lucide-react";

import type { Draft } from "@/lib/quick-add";

/** Tells people the form was filled in for them, and what to look at. */
export function DraftNotice({ draft }: { draft: Draft | undefined }) {
  if (!draft) return null;
  return (
    <div role="status" className="space-y-1 rounded-xl bg-muted p-4 text-sm">
      <p className="flex items-center gap-2 font-medium">
        <Sparkles aria-hidden className="size-4 shrink-0" /> Filled in for you. Check it before you save.
      </p>
      {draft.heard && <p className="pl-6 break-words text-muted-foreground">You said: “{draft.heard}”</p>}
      {draft.warnings.length > 0 && (
        <ul className="list-disc space-y-1 pl-10 break-words">
          {draft.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
