import Link from "next/link";
import { TicketX } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { buttonClasses } from "@/components/ui/Button";

export default function NotFoundPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20">
      <EmptyState
        code="VOID STUB · 404"
        icon={<TicketX className="h-6 w-6" aria-hidden="true" />}
        title="This page isn’t on the bill"
        description="The event, ticket, or route you are looking for may have moved or no longer exists."
        action={
          <Link href="/" className={buttonClasses({ variant: "primary" })}>
            Browse Live Events
          </Link>
        }
      />
    </div>
  );
}
