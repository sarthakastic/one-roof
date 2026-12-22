"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";

export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return async () => {
    await createClient().auth.signOut();
    // The next person to log in here must not see this person's flats.
    queryClient.clear();
    router.replace("/login");
    router.refresh();
  };
}
