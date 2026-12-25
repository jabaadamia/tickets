"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Ticket } from "lucide-react";
import { getMyTicketById } from "@/lib/api/tickets";
import { TicketResponse } from "@/types";
import TicketDetail from "@/components/tickets/TicketDetail";
import { AuthGuard } from "@/components/ui/AuthGuard";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";

function TicketPageContent() {
  const params = useParams();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const id = Number(rawId);
  const isValidId = Number.isInteger(id) && id > 0;

  const [ticket, setTicket] = useState<TicketResponse | null>(null);
  const [isLoading, setIsLoading] = useState(isValidId);
  const [notFound, setNotFound] = useState(!isValidId);

  useEffect(() => {
    if (!isValidId) return;
    let isMounted = true;

    getMyTicketById(id)
      .then((data) => {
        if (isMounted) setTicket(data);
      })
      .catch(() => {
        if (isMounted) setNotFound(true);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id, isValidId]);

  if (isLoading) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-8 space-y-4">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-[520px] w-full" />
      </div>
    );
  }

  if (notFound || !ticket) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          icon={<Ticket className="h-6 w-6 text-muted-foreground" aria-hidden="true" />}
          title="Ticket not found"
          description="We couldn't find this pass under your account."
          action={
            <Link href="/tickets" className={buttonClasses({ variant: "primary" })}>
              Back to My Tickets
            </Link>
          }
        />
      </div>
    );
  }

  return <TicketDetail ticket={ticket} />;
}

export default function TicketPage() {
  return (
    <AuthGuard>
      <TicketPageContent />
    </AuthGuard>
  );
}
