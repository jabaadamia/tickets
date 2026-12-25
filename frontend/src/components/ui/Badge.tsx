import React from "react";

export type BadgeVariant =
  | "default"
  | "primary"
  | "secondary"
  | "accent"
  | "destructive"
  | "dark"
  | "muted";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-popover text-foreground border-border",
  primary: "bg-primary/10 text-primary border-primary/25",
  secondary: "bg-secondary/10 text-secondary border-secondary/25",
  accent: "bg-accent text-foreground border-foreground/20",
  destructive: "bg-destructive/10 text-destructive border-destructive/25",
  dark: "bg-card-dark text-card border-card-dark",
  muted: "bg-muted text-foreground/85 border-transparent",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  variant = "default",
  className = "",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border font-mono text-[11px] font-medium tracking-wide tabular-nums ${BADGE_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
