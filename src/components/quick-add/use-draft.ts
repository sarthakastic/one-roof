"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import type { Draft, DraftKind } from "@/lib/quick-add";

export const draftKey = (flatId: string) => ["workspace", flatId, "draft"] as const;

/** The draft Quick add left for this form, if any. It's used once, so the next visit starts empty. */
export function useDraft(flatId: string, kind: DraftKind) {
  const queryClient = useQueryClient();
  const [draft] = useState(() => {
    const left = queryClient.getQueryData<Draft>(draftKey(flatId));
    return left?.kind === kind ? left : undefined;
  });
  useEffect(() => queryClient.removeQueries({ queryKey: draftKey(flatId), exact: true }), [queryClient, flatId]);
  return draft;
}
