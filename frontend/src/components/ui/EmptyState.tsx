import React from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-[var(--radius)] bg-muted/80 border border-border/40 ${className}`}
    />
  );
}

export function EmptyState({
  icon,
  code,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  code?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="riso-card p-8 sm:p-12 text-center max-w-lg mx-auto">
      {code && (
        <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-3">
          [{code}]
        </p>
      )}
      {icon && (
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[var(--radius)] border border-border bg-popover text-foreground">
          {icon}
        </div>
      )}
      <h2 className="text-xl font-bold mb-2">{title}</h2>
      <p className="text-sm text-muted-foreground max-w-sm mx-auto">{description}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
