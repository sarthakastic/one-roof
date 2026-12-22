"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { getMe, type Me } from "@/lib/api";

/** Loads the current user and sends them to profile setup if their name is missing. */
export function useMe() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMe()
      .then((data) => {
        if (data.needs_profile) router.replace("/onboarding/profile");
        else setMe(data);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't load your profile"));
  }, [router]);

  return { me, setMe, error };
}
