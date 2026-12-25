"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { toast } from "sonner";
import {
  register,
  registerOrganizer,
  resendVerification,
} from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import { AuthShell } from "./AuthShell";
import GoogleLoginButton from "./GoogleLoginButton";
import { Input } from "@/components/ui/Input";
import { Button, buttonClasses } from "@/components/ui/Button";

interface RegisterFormProps {
  mode: "customer" | "organizer";
}

export function RegisterForm({ mode }: RegisterFormProps) {
  const isOrganizer = mode === "organizer";
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedUser = username.trim();
    const trimmedEmail = email.trim();

    if (trimmedUser.length < 3 || trimmedUser.length > 20) {
      setError("Username must be between 3 and 20 characters.");
      return;
    }
    if (password.length < 8 || password.length > 64) {
      setError("Password must be between 8 and 64 characters.");
      return;
    }
    if (!/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9]).{8,}$/.test(password)) {
      setError("Password must include an uppercase letter, a lowercase letter, and a number.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        username: trimmedUser,
        email: trimmedEmail,
        password,
      };
      if (isOrganizer) {
        await registerOrganizer(payload);
      } else {
        await register(payload);
      }
      setRegisteredEmail(trimmedEmail);
      toast.success("Account created! Check your inbox to verify your email.");
    } catch (err) {
      setError(getErrorMessage(err, "Registration failed. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!registeredEmail) return;
    setIsResending(true);
    try {
      await resendVerification(registeredEmail);
      toast.success("Verification email sent again.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not resend verification email."));
    } finally {
      setIsResending(false);
    }
  };

  if (registeredEmail) {
    return (
      <AuthShell
        badge="Verification Sent"
        title="Check your inbox"
        subtitle="One last step before you can sign in."
      >
        <div className="text-center space-y-4 py-2">
          <div className="mx-auto h-12 w-12 rounded-full bg-popover border border-border flex items-center justify-center text-primary">
            <MailCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm text-foreground/85 leading-relaxed">
            We sent a verification link to{" "}
            <strong className="font-mono text-foreground">{registeredEmail}</strong>.
            Open the link to activate your account.
          </p>
          <div className="pt-2 space-y-2.5">
            <Link
              href="/auth/login"
              className={buttonClasses({ variant: "primary", fullWidth: true })}
            >
              Continue to Sign in
            </Link>
            <Button
              variant="outline"
              fullWidth
              onClick={handleResend}
              isLoading={isResending}
              loadingText="Sending..."
            >
              Resend verification email
            </Button>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      badge={isOrganizer ? "Organizer Account" : undefined}
      title={isOrganizer ? "Host events on Ticketebi" : "Create your account"}
      subtitle={
        isOrganizer
          ? "Publish events, manage ticket tiers, and scan QR passes at the door."
          : "Book concerts, festivals, and live shows with instant QR tickets."
      }
      footer={
        <>
          <p>
            Already have an account?{" "}
            <Link
              href="/auth/login"
              className="font-semibold text-foreground hover:text-primary transition-colors"
            >
              Sign in
            </Link>
          </p>
          {isOrganizer ? (
            <p className="text-xs">
              Just buying tickets?{" "}
              <Link
                href="/auth/register"
                className="text-secondary hover:underline font-medium"
              >
                Create a fan account
              </Link>
            </p>
          ) : (
            <p className="text-xs">
              Planning an event?{" "}
              <Link
                href="/auth/register-organizer"
                className="text-secondary hover:underline font-medium"
              >
                Register as an organizer
              </Link>
            </p>
          )}
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div
            role="alert"
            className="p-3 rounded-[var(--radius)] border border-destructive/30 bg-destructive/5 text-xs font-medium text-destructive"
          >
            {error}
          </div>
        )}

        <Input
          label="Username"
          name="username"
          type="text"
          autoComplete="username"
          placeholder={isOrganizer ? "tbilisi_live" : "yourname"}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          hint="3–20 characters"
          required
        />

        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <div className="relative">
          <Input
            label="Password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="Min. 8 chars with uppercase, lowercase, and a digit"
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

        <Input
          label="Confirm Password"
          name="confirmPassword"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="••••••••"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          isLoading={isSubmitting}
          loadingText="Creating account..."
        >
          {isOrganizer ? "Create Organizer Account" : "Create Account"}
        </Button>

        {!isOrganizer && (
          <>
            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-card px-2.5 text-muted-foreground">or</span>
              </div>
            </div>
            <GoogleLoginButton />
          </>
        )}
      </form>
    </AuthShell>
  );
}
