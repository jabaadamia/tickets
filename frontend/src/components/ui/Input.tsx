"use client";

import React, { useId } from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Input({
  label,
  hint,
  error,
  id,
  className = "",
  required,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-muted-foreground font-medium"
        >
          <span>
            {label}
            {required && (
              <span className="text-primary ml-1" aria-hidden="true">
                *
              </span>
            )}
          </span>
        </label>
      )}
      <input
        id={inputId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={`riso-slot w-full px-3.5 py-2.5 text-sm placeholder:text-muted-foreground/70 disabled:opacity-60 ${
          error ? "border-destructive" : ""
        } ${className}`}
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="font-mono text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="font-mono text-[11px] text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Textarea({
  label,
  hint,
  error,
  id,
  className = "",
  required,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const errorId = `${textareaId}-error`;
  const hintId = `${textareaId}-hint`;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={textareaId}
          className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-muted-foreground font-medium"
        >
          <span>
            {label}
            {required && (
              <span className="text-primary ml-1" aria-hidden="true">
                *
              </span>
            )}
          </span>
        </label>
      )}
      <textarea
        id={textareaId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={`riso-slot w-full px-3.5 py-2.5 text-sm placeholder:text-muted-foreground/70 disabled:opacity-60 ${
          error ? "border-destructive" : ""
        } ${className}`}
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="font-mono text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="font-mono text-[11px] text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
