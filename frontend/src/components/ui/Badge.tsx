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
  primary: "bg-primary text-primary-foreground border-primary",
  secondary: "bg-secondary text-secondary-foreground border-secondary",
  accent: "bg-accent text-foreground border-foreground",
  destructive: "bg-card text-destructive border-destructive",
  dark: "bg-card-dark text-card border-card-dark",
  muted: "bg-muted/70 text-foreground border-border",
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
      className={`riso-stamp inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold leading-tight ${BADGE_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
