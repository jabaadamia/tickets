"use client";

import React from "react";
import { mediaBaseURL } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";

export default function GoogleLoginButton({
  label = "Continue with Google",
}: {
  label?: string;
}) {
  const handleLogin = () => {
    window.location.href = `${mediaBaseURL}/oauth2/authorization/google`;
  };

  return (
    <Button type="button" variant="outline" fullWidth onClick={handleLogin}>
      <svg
        className="h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.48-1.69 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.1 14.69 3.2 12.17 3.2 7.22 3.2 3.2 7.22 3.2 12.5s4.02 9.3 8.97 9.3c5.18 0 8.61-3.64 8.61-8.77 0-.59-.07-1.04-.17-1.51z"
        />
      </svg>
      <span>{label}</span>
    </Button>
  );
}
