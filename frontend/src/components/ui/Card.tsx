import React from "react";

export function Card({
  variant = "paper",
  interactive = false,
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  variant?: "paper" | "dark";
  interactive?: boolean;
}) {
  const base =
    variant === "dark"
      ? "riso-card-dark"
      : interactive
      ? "riso-card-interactive"
      : "riso-card";
  return (
    <div className={`${base} ${className}`} {...props}>
      {children}
    </div>
  );
}

export function PerforatedDivider({ className = "" }: { className?: string }) {
  return <div className={`riso-tear-divider my-5 ${className}`} aria-hidden="true" />;
}
