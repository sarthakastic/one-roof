"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useMe } from "@/components/auth/use-me";
import { FORM_PATHS, type Draft } from "@/lib/quick-add";
import { switchDraft, type SwitchKind } from "@/lib/switch-kind";

import { KindButtons } from "./kind-buttons";
import { draftKey } from "./use-draft";

type Props = {
  flatId: string;
  kind: SwitchKind;
  /** Null while it isn't known. */
  today: string | null;
  disabled?: boolean;
  /** What the form says right now. */
  values: Partial<Draft>;
  /** What the form was filled in from, if anything. */
  draft?: Draft;
};

/** Opens the same details in another form. */
export function FormKindSwitch({ flatId, kind, today, disabled, values, draft }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { me } = useMe();
  const [to, setTo] = useState<SwitchKind | null>(null);
  // Lasts until the other form is on screen.
  const [changing, startChange] = useTransition();
  if (!me || !today) return null;

  function change(to: SwitchKind) {
    const now: Draft = {
      title: "", notes: null, date: null, end_date: null, time: null, repeat: "once", interval: 1, weekdays: [], people: [],
      warnings: draft?.warnings ?? [], heard: draft?.heard, ...values, kind,
    };
    queryClient.setQueryData(draftKey(flatId), switchDraft(now, to, me!.id, today!));
    setTo(to);
    startChange(() => router.replace(`/w/${flatId}/${FORM_PATHS[to]}`));
  }
  return <KindButtons kind={kind} disabled={disabled} changingTo={changing ? to : null} onSwitch={change} />;
}
