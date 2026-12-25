"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { verifyEmail, resendVerification } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/EmptyState";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error"
  );
  const [message, setMessage] = useState(
    token ? "" : "Missing verification token. Request a new link below."
  );
  const [email, setEmail] = useState("");
  const [isResending, setIsResending] = useState(false);
  const calledRef = useRef(false);

  useEffect(() => {
    if (!token || calledRef.current) return;
    calledRef.current = true;

    verifyEmail(token)
      .then((res) => {
        setStatus("success");
        setMessage(res.data?.message || "Your email has been verified.");
      })
      .catch((err) => {
        setStatus("error");
        setMessage(
          getErrorMessage(err, "This verification link is invalid or has expired.")
        );
      });
  }, [token]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setIsResending(true);
    try {
      await resendVerification(email.trim());
      toast.success("If an unverified account exists, a new link has been sent.");
      setEmail("");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to resend verification email."));
    } finally {
      setIsResending(false);
    }
  };

  if (status === "loading") {
    return (
      <AuthShell
        title="Verifying your email"
        subtitle="Just a moment while we activate your account..."
      >
        <div className="flex justify-center py-6">
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
        </div>
      </AuthShell>
    );
  }

  if (status === "success") {
    return (
      <AuthShell
        badge="Account Verified"
        title="You’re all set"
        subtitle={message}
      >
        <div className="text-center space-y-5 py-2">
          <div className="mx-auto h-12 w-12 rounded-full bg-popover border border-border flex items-center justify-center text-secondary">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <Link
            href="/auth/login"
            className={buttonClasses({ variant: "primary", size: "lg", fullWidth: true })}
          >
            Sign in to Ticketebi
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Verification failed"
      subtitle={message}
      footer={
        <Link
          href="/auth/login"
          className="font-semibold text-foreground hover:text-primary transition-colors"
        >
          Return to Sign in
        </Link>
      }
    >
      <div className="space-y-5">
        <div className="mx-auto h-12 w-12 rounded-full bg-destructive/10 border border-destructive/25 flex items-center justify-center text-destructive">
          <XCircle className="h-6 w-6" aria-hidden="true" />
        </div>

        <form onSubmit={handleResend} className="space-y-3">
          <Input
            label="Resend Verification Link"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button
            type="submit"
            variant="primary"
            fullWidth
            isLoading={isResending}
            loadingText="Sending..."
          >
            Send new link
          </Button>
        </form>
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-4 py-16">
          <Skeleton className="h-80 w-full" />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
