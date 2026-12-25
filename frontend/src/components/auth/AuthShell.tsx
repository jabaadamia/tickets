import React from "react";
import Link from "next/link";
import { Ticket } from "lucide-react";

interface AuthShellProps {
  badge?: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthShell({
  badge,
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) {
  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="riso-card p-6 sm:p-8 space-y-6">
        <div className="space-y-2 text-center">
          <Link
            href="/"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius)] bg-card-dark text-card mx-auto mb-1"
            aria-label="Ticketebi home"
          >
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </Link>
          {badge && (
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
              {badge}
            </p>
          )}
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>

        {children}

        {footer && (
          <div className="pt-4 border-t border-border text-center text-sm text-muted-foreground space-y-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
