import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ChoreMissing({ flatId, exists = false }: { flatId: string; exists?: boolean }) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">{exists ? "You can't edit this chore" : "Chore not found"}</h1>
      <p className="text-sm text-muted-foreground">
        {exists ? "Only an admin or the person who added it can." : "It may have been archived. The flat's history still has it."}
      </p>
      <Link href={`/w/${flatId}/chores`} className={cn(buttonVariants({ size: "lg" }))}>
        See all chores
      </Link>
    </div>
  );
}
