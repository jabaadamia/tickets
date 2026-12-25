"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Ticket, Receipt, RotateCcw } from "lucide-react";
import { getMyTickets } from "@/lib/api/tickets";
import { getErrorMessage } from "@/lib/api/client";
import { TicketResponse } from "@/types";
import TicketCard from "@/components/tickets/TicketCard";
import { AuthGuard } from "@/components/ui/AuthGuard";
import { Button, buttonClasses } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";

type TicketFilter = "ALL" | "VALID" | "USED";

function MyTicketsContent() {
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [filter, setFilter] = useState<TicketFilter>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getMyTickets();
      setTickets(data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your tickets."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const counts = useMemo(
    () => ({
      ALL: tickets.length,
      VALID: tickets.filter((t) => t.status === "VALID").length,
      USED: tickets.filter((t) => t.status === "USED").length,
    }),
    [tickets]
  );

  const filteredTickets = useMemo(() => {
    if (filter === "ALL") return tickets;
    return tickets.filter((t) => t.status === filter);
  }, [tickets, filter]);

  const tabs: { key: TicketFilter; label: string }[] = [
    { key: "ALL", label: "All Passes" },
    { key: "VALID", label: "Active" },
    { key: "USED", label: "Checked In" },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">My Tickets</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Show any QR pass at the venue entrance for instant check-in.
          </p>
        </div>
        <Link
          href="/orders"
          className={buttonClasses({ variant: "outline", size: "sm" })}
        >
          <Receipt className="h-4 w-4" aria-hidden="true" />
          <span>Order History</span>
        </Link>
      </div>

      {!isLoading && !error && tickets.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? "bg-card-dark text-card"
                    : "bg-card border border-border text-foreground/80 hover:border-foreground/35"
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] opacity-75 tabular-nums">
                  {counts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : error ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6 text-destructive" aria-hidden="true" />}
          title="Could not load tickets"
          description={error}
          action={
            <Button variant="outline" onClick={loadTickets}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          }
        />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6 text-muted-foreground" aria-hidden="true" />}
          title="Your ticket wallet is empty"
          description="Once you confirm an event order, your digital QR passes will appear right here."
          action={
            <Link href="/" className={buttonClasses({ variant: "primary" })}>
              Browse Upcoming Events
            </Link>
          }
        />
      ) : filteredTickets.length === 0 ? (
        <EmptyState
          title="No passes in this category"
          description="Try switching to another filter tab above."
          action={
            <Button variant="outline" onClick={() => setFilter("ALL")}>
              Show all passes
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredTickets.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function MyTicketsPage() {
  return (
    <AuthGuard>
      <MyTicketsContent />
    </AuthGuard>
  );
}
