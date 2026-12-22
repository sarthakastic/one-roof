"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { errorMessage, getMe, type Me } from "@/lib/api";

export const ME_KEY = ["me"];

/** Loads the current user and sends them to profile setup if their name is missing. */
export function useMe() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, error } = useQuery({ queryKey: ME_KEY, queryFn: getMe });
  const needsProfile = data?.needs_profile ?? false;

  useEffect(() => {
    if (needsProfile) router.replace("/onboarding/profile");
  }, [needsProfile, router]);

  return {
    me: data && !needsProfile ? data : null,
    setMe: (me: Me) => queryClient.setQueryData(ME_KEY, me),
    error: error && !data ? errorMessage(error) : null,
  };
}
