import Link from "next/link";
import { TicketX } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { buttonClasses } from "@/components/ui/Button";

export default function NotFoundPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20">
      <EmptyState
        icon={<TicketX className="h-6 w-6 text-muted-foreground" aria-hidden="true" />}
        title="Page not found"
        description="The event, order, or page you requested could not be found."
        action={
          <Link href="/" className={buttonClasses({ variant: "primary" })}>
            Browse Upcoming Events
          </Link>
        }
      />
    </div>
  );
}
