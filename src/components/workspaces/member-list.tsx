"use client";

import { MoreHorizontal } from "lucide-react";
import { useState } from "react";

import { PersonStatus } from "@/components/availability/person-status";
import { useAvailability } from "@/components/availability/queries";
import { LoadError, LoadingRows } from "@/components/layout/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { awayNow } from "@/lib/availability";
import { describeDates } from "@/lib/chores";
import { formatDate } from "@/lib/history";
import type { Member } from "@/lib/workspaces";

import { ConfirmDialog } from "./confirm-dialog";
import { MemberAvatar } from "./member-avatar";
import { useChangeRole, useMembers, useRemoveMember } from "./queries";

type Props = { workspaceId: string; myId: string; isAdmin: boolean };

export function MemberList({ workspaceId, myId, isAdmin }: Props) {
  const { data: members, error, refetch } = useMembers(workspaceId);
  const { data: availability } = useAvailability(workspaceId);
  const changeRole = useChangeRole(workspaceId);
  const removeMember = useRemoveMember(workspaceId);
  const [removing, setRemoving] = useState<Member | null>(null);

  if (error && !members) return <LoadError error={error} onRetry={() => refetch()} />;
  if (!members) return <LoadingRows />;

  return (
    <>
      <ul className="divide-y rounded-xl border">
        {members.map((member) => {
          const person = availability?.people.find((p) => p.user_id === member.user_id);
          const nextTrip = person?.away.find((trip) => trip !== awayNow(person, availability!.today));
          return (
            <li key={member.user_id} className="flex items-center gap-3 p-4">
              <MemberAvatar name={member.name} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium">
                  <span className="truncate">{member.name}</span>
                  {member.user_id === myId && <span className="font-normal text-muted-foreground">(you)</span>}
                  {member.role === "admin" && <Badge variant="secondary">Admin</Badge>}
                </p>
                {person && <PersonStatus person={person} today={availability!.today} />}
                {nextTrip && <p className="text-sm text-muted-foreground">Going away {describeDates(nextTrip)}</p>}
                <p className="text-sm text-muted-foreground">Joined {formatDate(member.joined_at)}</p>
              </div>
              {isAdmin && member.user_id !== myId && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={<Button variant="ghost" size="icon-lg" aria-label={`Manage ${member.name}`} />}
                  >
                    <MoreHorizontal aria-hidden />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem
                      onClick={() =>
                        changeRole.mutate({
                          userId: member.user_id,
                          role: member.role === "admin" ? "member" : "admin",
                        })
                      }
                    >
                      {member.role === "admin" ? "Remove as admin" : "Make admin"}
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onClick={() => setRemoving(member)}>
                      Remove from flat
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={!!removing}
        title={`Remove ${removing?.name ?? "this person"}?`}
        description="They'll lose access to the flat, but can still see its history up to now."
        confirmLabel="Remove"
        onConfirm={() => removing && removeMember.mutate({ userId: removing.user_id })}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
