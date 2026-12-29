"use client";

import { Check, ChevronsUpDown, House, LogOut, Plus, Settings, UserRound } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/art/logo";
import { useMe } from "@/components/auth/use-me";
import { useSignOut } from "@/components/auth/use-sign-out";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useWorkspaces } from "@/components/workspaces/queries";

export function FlatSwitcher({ current }: { current: { id: string; name: string } }) {
  const { data } = useWorkspaces();
  const { me } = useMe();
  const signOut = useSignOut();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`One Roof, ${current.name}. Switch flat or open account menu`}
        className="flex min-h-11 w-full max-w-full items-center gap-2 rounded-lg px-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Logo />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block font-semibold tracking-tight">One Roof</span>
          <span className="block truncate text-sm text-muted-foreground">{current.name}</span>
        </span>
        <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Your flats</DropdownMenuLabel>
          {data?.current.map((flat) => (
            <DropdownMenuItem key={flat.id} render={<Link href={`/w/${flat.id}`} />}>
              <span className="min-w-0 flex-1 truncate">{flat.name}</span>
              {flat.id === current.id && <Check aria-label="Current flat" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href={`/w/${current.id}/settings`} />}>
          <Settings aria-hidden /> Flat settings
        </DropdownMenuItem>
        {!me?.is_demo && (
          <DropdownMenuItem render={<Link href="/onboarding/flat" />}>
            <Plus aria-hidden /> Create a flat
          </DropdownMenuItem>
        )}
        <DropdownMenuItem render={<Link href="/flats" />}>
          <House aria-hidden /> All flats
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href={`/w/${current.id}/account`} />}>
          <UserRound aria-hidden /> My account
        </DropdownMenuItem>
        <DropdownMenuItem onClick={signOut}>
          <LogOut aria-hidden /> {me?.is_demo ? "Leave the demo" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
