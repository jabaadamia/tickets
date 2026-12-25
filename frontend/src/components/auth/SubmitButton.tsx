import React from "react";
import { Button } from "@/components/ui/Button";

export default function SubmitButton({
  str,
  isLoading = false,
}: {
  str: string;
  isLoading?: boolean;
}) {
  return (
    <Button type="submit" variant="primary" fullWidth isLoading={isLoading}>
      {str}
    </Button>
  );
}
