"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiBaseURL } from "@/lib/api/client";
import { AuthShell } from "@/components/auth/AuthShell";

export default function AuthCallbackPage() {
  const router = useRouter();
  const { login } = useAuth();
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const completeLogin = async () => {
      try {
        const res = await fetch(`${apiBaseURL}/auth/refresh-token`, {
          method: "POST",
          credentials: "include",
        });

        if (!res.ok) throw new Error("Failed to refresh token");

        const data = await res.json();
        if (!data?.accessToken) throw new Error("No access token returned");

        login(data.accessToken);
        router.replace("/");
      } catch {
        router.replace("/auth/login?error=oauth_callback_failed");
      }
    };

    void completeLogin();
  }, [login, router]);

  return (
    <AuthShell
      title="Signing you in"
      subtitle="Completing your Google authentication..."
    >
      <div className="flex justify-center py-6">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
      </div>
    </AuthShell>
  );
}
