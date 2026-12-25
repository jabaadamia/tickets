"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { login, resendVerification } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import { useAuth } from "@/context/AuthContext";
import { AuthShell } from "@/components/auth/AuthShell";
import GoogleLoginButton from "@/components/auth/GoogleLoginButton";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/EmptyState";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login: contextLogin } = useAuth();

  const oauthError = searchParams.get("error");
  const nextPath = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(
    oauthError === "oauth_callback_failed"
      ? "Google sign-in could not be completed. Please try again."
      : ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setShowResend(false);

    if (!email.trim() || !password) {
      setError("Please enter your email or username and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await login({ email: email.trim(), password });
      contextLogin(res.data.accessToken);
      toast.success("Welcome back!");
      const safeNext =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : "/";
      router.push(safeNext);
    } catch (err) {
      const msg = getErrorMessage(err, "Invalid email/username or password.");
      setError(msg);
      if (msg.toLowerCase().includes("verify")) {
        setShowResend(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    const trimmed = email.trim();
    if (!trimmed.includes("@")) {
      toast.error("Enter your email address in the field above to resend verification.");
      return;
    }
    setIsResending(true);
    try {
      await resendVerification(trimmed);
      toast.success("If your account is unverified, a fresh link has been emailed.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not resend verification email."));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to access your orders, QR tickets, or organizer studio."
      footer={
        <>
          <p>
            Don&apos;t have an account?{" "}
            <Link
              href="/auth/register"
              className="font-semibold text-foreground hover:text-primary transition-colors"
            >
              Sign up
            </Link>
          </p>
          <p className="text-xs">
            Organizing events?{" "}
            <Link
              href="/auth/register-organizer"
              className="text-secondary hover:underline font-medium"
            >
              Register as an organizer
            </Link>
          </p>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div
            role="alert"
            className="p-3 rounded-[var(--radius)] border border-destructive/30 bg-destructive/5 text-xs font-medium text-destructive space-y-2"
          >
            <p>{error}</p>
            {showResend && (
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={isResending}
                className="underline font-semibold text-foreground hover:text-primary cursor-pointer"
              >
                {isResending ? "Sending verification email..." : "Resend verification email"}
              </button>
            )}
          </div>
        )}

        <Input
          label="Email or Username"
          name="email"
          type="text"
          autoComplete="username"
          placeholder="you@example.com or username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <div className="relative">
          <Input
            label="Password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="pr-10"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-[34px] text-muted-foreground hover:text-foreground cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          isLoading={isSubmitting}
          loadingText="Signing in..."
        >
          Sign in
        </Button>

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-card px-2.5 text-muted-foreground">or</span>
          </div>
        </div>

        <GoogleLoginButton />
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-4 py-16">
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
