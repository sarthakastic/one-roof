import { cn } from "cn";
import Link from "next/link";

const linkStyle = "inline-flex min-h-10 items-center px-2 hover:underline";

export function LegalLinks({ className }: { className?: string }) {
  return (
    <nav aria-label="Legal" className={cn("flex justify-center gap-2 text-xs text-muted-foreground", className)}>
      <Link href="/privacy" className={linkStyle}>
        Privacy
      </Link>
      <Link href="/terms" className={linkStyle}>
        Terms
      </Link>
    </nav>
  );
}
