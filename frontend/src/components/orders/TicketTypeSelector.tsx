"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShieldCheck, Ticket, Clock } from "lucide-react";
import { toast } from "sonner";
import { TicketTypeResponse, CreateOrderItemRequest } from "@/types";
import { createDraftOrder } from "@/lib/api/orders";
import { getErrorMessage } from "@/lib/api/client";
import { formatCurrency, formatShortDate } from "@/lib/formatters";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

interface TicketTypeSelectorProps {
  ticketTypes: TicketTypeResponse[];
  eventId: number;
}

function getSaleState(tt: TicketTypeResponse): "active" | "upcoming" | "ended" {
  const now = Date.now();
  const start = new Date(tt.saleStartTime).getTime();
  const end = new Date(tt.saleEndTime).getTime();
  if (!Number.isNaN(start) && now < start) return "upcoming";
  if (!Number.isNaN(end) && now > end) return "ended";
  return "active";
}

export default function TicketTypeSelector({
  ticketTypes,
  eventId,
}: TicketTypeSelectorProps) {
  const router = useRouter();
  const { isLoggedIn } = useAuth();
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [contactEmail, setContactEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (ticketTypes.length === 0) {
    return (
      <div className="riso-card p-6 text-center space-y-2">
        <Ticket className="h-6 w-6 text-muted-foreground mx-auto" aria-hidden="true" />
        <h2 className="text-base font-bold">Tickets not on sale yet</h2>
        <p className="text-sm text-muted-foreground">
          The organizer hasn&apos;t published ticket tiers for this event yet.
        </p>
      </div>
    );
  }

  const updateQuantity = (ticketTypeId: number, delta: number, max: number) => {
    setQuantities((prev) => {
      const current = prev[ticketTypeId] ?? 0;
      const next = Math.max(0, Math.min(current + delta, max));
      return { ...prev, [ticketTypeId]: next };
    });
  };

  const sortedTicketTypes = [...ticketTypes].sort((a, b) => a.price - b.price);

  const items: CreateOrderItemRequest[] = sortedTicketTypes
    .map((tt) => ({ ticketTypeId: tt.id, quantity: quantities[tt.id] ?? 0 }))
    .filter((item) => item.quantity > 0);

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalCents = sortedTicketTypes.reduce((sum, tt) => {
    const qty = quantities[tt.id] ?? 0;
    return sum + Math.round(tt.price * 100) * qty;
  }, 0);
  const total = totalCents / 100;

  const handleBuy = async () => {
    if (items.length === 0) return;
    if (!isLoggedIn) {
      router.push(`/auth/login?next=${encodeURIComponent(`/events/${eventId}`)}`);
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const order = await createDraftOrder({
        items,
        contactEmail: contactEmail.trim() || undefined,
      });
      toast.success("Tickets reserved for 10 minutes");
      router.push(`/orders/${order.id}`);
    } catch (err) {
      setError(getErrorMessage(err, "Could not create order. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="riso-card overflow-hidden">
      <div className="px-5 py-4 border-b border-border bg-popover flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold">Select Tickets</h2>
          <p className="text-xs text-muted-foreground">
            Choose quantities to reserve your passes
          </p>
        </div>
        <Badge variant="default">{ticketTypes.length} tiers</Badge>
      </div>

      <div className="p-5 space-y-3">
        {sortedTicketTypes.map((tt) => {
          const available = tt.availableQuantity;
          const maxQty = Math.min(available, tt.maxPurchase);
          const qty = quantities[tt.id] ?? 0;
          const soldOut = available <= 0;
          const saleState = getSaleState(tt);
          const disabled = soldOut || saleState !== "active";

          return (
            <div
              key={tt.id}
              className={`rounded-[var(--radius)] border p-4 transition-colors ${
                qty > 0
                  ? "border-foreground bg-popover"
                  : "border-border bg-card"
              } ${disabled ? "opacity-65" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-sm text-foreground">
                      {tt.name}
                    </p>
                    {soldOut ? (
                      <Badge variant="muted">Sold out</Badge>
                    ) : saleState === "upcoming" ? (
                      <Badge variant="secondary">
                        Starts {formatShortDate(tt.saleStartTime)}
                      </Badge>
                    ) : saleState === "ended" ? (
                      <Badge variant="muted">Sales ended</Badge>
                    ) : available <= 25 ? (
                      <Badge variant="primary">{available} left</Badge>
                    ) : null}
                  </div>

                  {tt.description && (
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      {tt.description}
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center gap-3">
                    <span className="font-mono text-base font-bold text-foreground tabular-nums">
                      {formatCurrency(tt.price)}
                    </span>
                    {!disabled && (
                      <span className="font-mono text-[11px] text-muted-foreground">
                        Max {maxQty} per order
                      </span>
                    )}
                  </div>
                </div>

                {!disabled && (
                  <div
                    className="inline-flex items-center rounded-[var(--radius)] border border-border bg-card shrink-0"
                    role="group"
                    aria-label={`Quantity for ${tt.name}`}
                  >
                    <button
                      type="button"
                      onClick={() => updateQuantity(tt.id, -1, maxQty)}
                      disabled={qty <= 0}
                      aria-label={`Decrease ${tt.name} quantity`}
                      className="h-8 w-8 flex items-center justify-center text-foreground hover:bg-muted disabled:opacity-35 cursor-pointer rounded-l-[var(--radius)]"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(tt.id, 1, maxQty)}
                      disabled={qty >= maxQty}
                      aria-label={`Increase ${tt.name} quantity`}
                      className="h-8 w-8 flex items-center justify-center text-foreground hover:bg-muted disabled:opacity-35 cursor-pointer rounded-r-[var(--radius)]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Optional ticket delivery email when logged in and items selected */}
        {isLoggedIn && totalCount > 0 && (
          <div className="pt-2">
            <label
              htmlFor="order-contact-email"
              className="block text-xs font-medium text-muted-foreground mb-1.5"
            >
              Ticket delivery email (optional — defaults to account email)
            </label>
            <input
              id="order-contact-email"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="name@example.com"
              className="riso-slot w-full h-9 px-3 text-sm"
            />
          </div>
        )}

        {error && (
          <p role="alert" className="text-xs font-medium text-destructive pt-1">
            {error}
          </p>
        )}

        {/* Total & Checkout CTA */}
        <div className="pt-4 mt-2 border-t border-dashed border-border space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">
                {totalCount > 0
                  ? `${totalCount} ${totalCount === 1 ? "ticket" : "tickets"} selected`
                  : "Select at least 1 ticket"}
              </p>
              <p className="font-mono text-xl font-bold tabular-nums mt-0.5">
                {formatCurrency(total)}
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleBuy}
            disabled={totalCount === 0}
            isLoading={isSubmitting}
            loadingText="Reserving tickets..."
          >
            {isLoggedIn
              ? totalCount > 0
                ? `Continue to Checkout (${totalCount})`
                : "Select Tickets"
              : "Sign in to Reserve Tickets"}
          </Button>

          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
              Instant QR delivery
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              10-min seat hold
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
