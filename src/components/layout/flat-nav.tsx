"use client";

import { CalendarDays, HandHelping, History, House, ListChecks, Settings, Sparkles, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { path: "", label: "Home", icon: House },
  { path: "/chores", label: "Chores", icon: ListChecks },
  { path: "/calendar", label: "Calendar", icon: CalendarDays },
  { path: "/requests", label: "Requests", icon: HandHelping },
  { path: "/flatmates", label: "Flatmates", icon: Users },
  { path: "/assistant", label: "Ask AI", icon: Sparkles },
  { path: "/history", label: "History", icon: History },
  { path: "/settings", label: "Settings", icon: Settings },
];
// Phones have it at the top instead, because a ninth tab doesn't fit in the bar.
const ACCOUNT = { path: "/account", label: "My account", icon: UserRound };

/** Bottom bar on phones, vertical list in the desktop sidebar. */
export function FlatNav({ workspaceId, variant }: { workspaceId: string; variant: "bar" | "sidebar" }) {
  const pathname = usePathname();
  const layout =
    variant === "bar"
      ? {
          list: "flex",
          item: "min-w-0 flex-1",
          // Eight fit across a small phone only with small, tight labels.
          link: "min-h-14 flex-col justify-center gap-1 text-[0.625rem] tracking-tight aria-[current]:[&_svg]:-translate-y-0.5",
        }
      : { list: "space-y-1", item: "", link: "min-h-10 gap-3 rounded-lg px-3 text-sm hover:bg-muted aria-[current]:bg-muted" };

  return (
    <nav aria-label="Flat">
      <ul className={layout.list}>
        {(variant === "sidebar" ? [...ITEMS, ACCOUNT] : ITEMS).map(({ path, label, icon: Icon }) => {
          const href = `/w/${workspaceId}${path}`;
          const active = pathname === href || (path !== "" && pathname.startsWith(`${href}/`));
          return (
            <li key={label} className={layout.item}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current]:font-medium aria-[current]:text-foreground ${layout.link}`}
              >
                <Icon aria-hidden className="size-5 shrink-0 transition-transform" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
