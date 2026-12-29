"use client";

import { useParams } from "next/navigation";

import { useMe } from "@/components/auth/use-me";
import { MyAvailability } from "@/components/availability/my-availability";
import { LoadingRows } from "@/components/layout/states";
import { InvitePanel } from "@/components/workspaces/invite-panel";
import { MemberList } from "@/components/workspaces/member-list";
import { useWorkspace } from "@/components/workspaces/queries";
import { WHATSAPP_LOGIN } from "@/lib/google-auth";

export default function FlatmatesPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { me } = useMe();
  const { data: flat } = useWorkspace(workspaceId);

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Flatmates</h1>
      {me && flat ? (
        <>
          <MyAvailability flatId={workspaceId} myId={me.id} />
          {flat.role === "admin" && !me.is_demo && (
            <InvitePanel workspaceId={workspaceId} flatName={flat.name} showWhatsApp={WHATSAPP_LOGIN} />
          )}
          <MemberList workspaceId={workspaceId} myId={me.id} isAdmin={flat.role === "admin"} />
        </>
      ) : (
        <LoadingRows />
      )}
    </>
  );
}
