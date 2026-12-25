"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertOctagon, RotateCcw } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20">
      <EmptyState
        code="PRESS JAM · 500"
        icon={<AlertOctagon className="h-6 w-6 text-destructive" aria-hidden="true" />}
        title="Something went off-register"
        description="An unexpected error occurred while rendering this page. You can try reloading this view or head back to the events index."
        action={
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button variant="primary" onClick={reset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Try again</span>
            </Button>
            <Link href="/" className={buttonClasses({ variant: "outline" })}>
              Back to Events
            </Link>
          </div>
        }
      />
    </div>
  );
}
