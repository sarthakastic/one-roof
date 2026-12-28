import Link from "next/link";

import { House } from "@/components/art/house";
import { buttonVariants } from "@/components/ui/button";

const DARK = ["a", "b", "c"].map((key) => ({ key, lit: false }));

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-10 text-center">
      <House windows={DARK} className="w-44" />
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Nobody&apos;s home</h1>
        <p className="text-sm text-muted-foreground">This page doesn&apos;t exist, or it has moved out.</p>
      </div>
      <Link href="/" className={buttonVariants({ size: "lg", className: "h-11 px-5" })}>
        Go home
      </Link>
    </main>
  );
}
