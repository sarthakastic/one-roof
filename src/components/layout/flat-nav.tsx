"use client";

import { History, House, Settings, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { path: "", label: "Home", icon: House },
  { path: "/flatmates", label: "Flatmates", icon: Users },
  { path: "/history", label: "History", icon: History },
  { path: "/settings", label: "Settings", icon: Settings },
];

/** Bottom bar on phones, vertical list in the desktop sidebar. */
export function FlatNav({ workspaceId, variant }: { workspaceId: string; variant: "bar" | "sidebar" }) {
  const pathname = usePathname();
  const layout =
    variant === "bar"
      ? { list: "flex", item: "flex-1", link: "min-h-14 flex-col justify-center gap-1 text-xs" }
      : { list: "space-y-1", item: "", link: "min-h-10 gap-3 rounded-lg px-3 text-sm hover:bg-muted aria-[current]:bg-muted" };

  return (
    <nav aria-label="Flat">
      <ul className={layout.list}>
        {ITEMS.map(({ path, label, icon: Icon }) => {
          const href = `/w/${workspaceId}${path}`;
          return (
            <li key={label} className={layout.item}>
              <Link
                href={href}
                aria-current={pathname === href ? "page" : undefined}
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
