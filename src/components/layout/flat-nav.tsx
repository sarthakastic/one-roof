"use client";

import { CalendarDays, HandHelping, History, House, ListChecks, Settings, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Phones fit five. The assistant and history are one tap away on Home, and settings are in the flat menu.
const ITEMS = [
  { path: "", label: "Home", icon: House },
  { path: "/chores", label: "Chores", icon: ListChecks },
  { path: "/calendar", label: "Calendar", icon: CalendarDays },
  { path: "/requests", label: "Requests", icon: HandHelping },
  { path: "/flatmates", label: "Flatmates", icon: Users },
  { path: "/assistant", label: "Ask", icon: Sparkles, sidebarOnly: true },
  { path: "/history", label: "History", icon: History, sidebarOnly: true },
  { path: "/settings", label: "Settings", icon: Settings, sidebarOnly: true },
];

/** Bottom bar on phones, vertical list in the desktop sidebar. */
export function FlatNav({ workspaceId, variant }: { workspaceId: string; variant: "bar" | "sidebar" }) {
  const pathname = usePathname();
  const items = variant === "bar" ? ITEMS.filter((item) => !item.sidebarOnly) : ITEMS;
  const layout =
    variant === "bar"
      ? { list: "flex", item: "flex-1", link: "min-h-14 flex-col justify-center gap-1 text-xs" }
      : { list: "space-y-1", item: "", link: "min-h-10 gap-3 rounded-lg px-3 text-sm hover:bg-muted aria-[current]:bg-muted" };

  return (
    <nav aria-label="Flat">
      <ul className={layout.list}>
        {items.map(({ path, label, icon: Icon }) => {
          const href = `/w/${workspaceId}${path}`;
          const active = pathname === href || (path !== "" && pathname.startsWith(`${href}/`));
          return (
            <li key={label} className={layout.item}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current]:font-medium aria-[current]:text-foreground ${layout.link}`}
              >
                <Icon aria-hidden className="size-5" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
