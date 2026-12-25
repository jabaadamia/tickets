import React from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "accent"
  | "outline"
  | "ghost"
  | "destructive";

export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "foil-pink font-semibold",
  secondary:
    "bg-secondary text-secondary-foreground border border-foreground/30 shadow-[2px_2px_0_color-mix(in_srgb,var(--foreground)_24%,transparent)] hover:brightness-110 active:translate-y-[1px] font-semibold",
  accent: "foil-accent font-semibold",
  outline:
    "bg-card text-foreground border border-border shadow-[2px_2px_0_color-mix(in_srgb,var(--foreground)_12%,transparent)] hover:border-foreground hover:bg-popover active:translate-y-[1px] font-medium",
  ghost:
    "bg-transparent text-foreground border border-transparent hover:bg-muted/50 hover:border-border/60 active:translate-y-[1px] font-medium",
  destructive:
    "bg-destructive text-primary-foreground border border-foreground/30 shadow-[2px_2px_0_color-mix(in_srgb,var(--foreground)_24%,transparent)] hover:brightness-105 active:translate-y-[1px] font-semibold",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-sm gap-2.5",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}): string {
  return [
    "inline-flex items-center justify-center rounded-[var(--radius)] cursor-pointer select-none transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  isLoading?: boolean;
  loadingText?: string;
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  isLoading = false,
  loadingText,
  disabled,
  className = "",
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>{loadingText ?? children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
