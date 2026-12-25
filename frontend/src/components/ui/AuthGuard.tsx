"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Skeleton, EmptyState } from "./EmptyState";
import { buttonClasses } from "./Button";

interface AuthGuardProps {
  children: React.ReactNode;
  requireOrganizer?: boolean;
}

export function AuthGuard({ children, requireOrganizer = false }: AuthGuardProps) {
  const { isAuthInitialized, isLoggedIn, isOrganizer } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isAuthInitialized) return;
    if (!isLoggedIn) {
      const next = encodeURIComponent(pathname || "/");
      router.replace(`/auth/login?next=${next}`);
    }
  }, [isAuthInitialized, isLoggedIn, pathname, router]);

  if (!isAuthInitialized || !isLoggedIn) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (requireOrganizer && !isOrganizer) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          code="ACCESS · 403"
          icon={<ShieldAlert className="h-6 w-6" aria-hidden="true" />}
          title="Organizer access required"
          description="This area is reserved for event organizers. Sign in with an organizer account to publish events or scan tickets."
          action={
            <Link href="/" className={buttonClasses({ variant: "primary" })}>
              Back to Events
            </Link>
          }
        />
      </div>
    );
  }

  return <>{children}</>;
}
