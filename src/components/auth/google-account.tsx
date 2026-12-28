"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

import { GoogleButton } from "@/components/auth/google-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Me } from "@/lib/api";
import { connectGoogle, googleErrorMessage } from "@/lib/google-auth";

/** Shows the connected Google account, or lets someone who joined by phone add one. */
export function GoogleAccount({ me }: { me: Me }) {
  const router = useRouter();

  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get("google");
    if (!result) return;
    const message = googleErrorMessage(result);
    // A fixed id, because React runs effects twice in development.
    if (message) toast.error(message, { id: "google" });
    else if (result === "connected" && me.email) toast.success("Google account connected", { id: "google" });
    router.replace("/settings");
  }, [me.email, router]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Google account</CardTitle>
        <CardDescription>
          {me.email
            ? "You log in with this account. Flatmates can't see your email."
            : "Connect Google to log in with it. Your flats and history stay as they are."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {me.email ? (
          <p className="break-all text-sm font-medium">{me.email}</p>
        ) : (
          <GoogleButton start={connectGoogle}>Connect Google</GoogleButton>
        )}
      </CardContent>
    </Card>
  );
}
