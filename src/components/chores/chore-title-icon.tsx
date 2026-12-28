import { createElement } from "react";

import { choreIcon } from "@/lib/chore-icon";
import { cn } from "@/lib/utils";

export function ChoreTitleIcon({ title, className }: { title: string; className?: string }) {
  return createElement(choreIcon(title), { "aria-hidden": true, strokeWidth: 1.75, className: cn("size-5 shrink-0", className) });
}
