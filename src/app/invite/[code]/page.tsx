import type { Metadata } from "next";

import { JoinFlat } from "@/components/workspaces/join-flat";

// WhatsApp shows this title when the link is shared, so it stays generic.
export const metadata: Metadata = {
  title: "You're invited to a flat on One Roof",
  description: "Open the link to join your flatmates.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  return <JoinFlat code={(await params).code} />;
}
