"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Next to the bell on phones, where the bottom bar has no room for a ninth tab. */
export function AccountLink({ flatId }: { flatId: string }) {
  const href = `/w/${flatId}/account`;
  return (
    <Link
      href={href}
      aria-label="My account"
      aria-current={usePathname() === href ? "page" : undefined}
      className="flex size-11 shrink-0 items-center justify-center rounded-lg outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current]:bg-muted md:hidden"
    >
      <UserRound aria-hidden className="size-5" />
    </Link>
  );
}
