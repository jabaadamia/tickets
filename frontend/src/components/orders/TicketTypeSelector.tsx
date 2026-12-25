"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { TicketTypeResponse, CreateOrderItemRequest } from "@/types";
import { createDraftOrder } from "@/lib/api/orders";
import { getErrorMessage } from "@/lib/api/client";
import { formatCurrency } from "@/lib/formatters";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";

interface TicketTypeSelectorProps {
  ticketTypes: TicketTypeResponse[];
  eventId: number;
}

export default function TicketTypeSelector({
  ticketTypes,
  eventId,
}: TicketTypeSelectorProps) {
  const router = useRouter();
  const { isLoggedIn } = useAuth();
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (ticketTypes.length === 0) {
    return <p className="text-muted-foreground mt-6">Tickets not available yet.</p>;
  }

  const handleQuantityChange = (ticketTypeId: number, value: number, max: number) => {
    const intVal = Number.isFinite(value) ? Math.floor(value) : 0;
    const clamped = Math.max(0, Math.min(intVal, max));
    setQuantities((prev) => ({ ...prev, [ticketTypeId]: clamped }));
  };

  const items: CreateOrderItemRequest[] = ticketTypes
    .map((tt) => ({ ticketTypeId: tt.id, quantity: quantities[tt.id] ?? 0 }))
    .filter((item) => item.quantity > 0);

  const totalCents = ticketTypes.reduce((sum, tt) => {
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
      const order = await createDraftOrder({ items });
      router.push(`/orders/${order.id}`);
    } catch (err) {
      setError(getErrorMessage(err, "Could not create order. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mt-8 border-t border-dashed border-border pt-6">
      <h2 className="text-xl font-bold mb-4">Tickets</h2>
      <div className="space-y-3">
        {ticketTypes.map((tt) => {
          const available = tt.availableQuantity;
          const qty = quantities[tt.id] ?? 0;
          const soldOut = available <= 0;

          return (
            <div
              key={tt.id}
              className="riso-card flex items-center justify-between gap-4 p-4"
            >
              <div>
                <p className="font-semibold">{tt.name}</p>
                {tt.description && (
                  <p className="text-sm text-muted-foreground">{tt.description}</p>
                )}
                <p className="font-mono text-sm font-semibold tabular-nums mt-1">
                  {formatCurrency(tt.price)}
                </p>
                {soldOut && (
                  <p className="font-mono text-xs uppercase text-destructive mt-1">
                    Sold out
                  </p>
                )}
              </div>

              {!soldOut && (
                <input
                  type="number"
                  step={1}
                  min={0}
                  max={Math.min(available, tt.maxPurchase)}
                  value={qty}
                  aria-label={`Quantity for ${tt.name}`}
                  onChange={(e) =>
                    handleQuantityChange(
                      tt.id,
                      Number(e.target.value),
                      Math.min(available, tt.maxPurchase)
                    )
                  }
                  className="riso-slot w-20 px-2 py-1.5 text-center font-mono tabular-nums"
                />
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="font-mono text-xs text-destructive mt-3">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between mt-6">
        <p className="font-mono font-bold text-lg tabular-nums">
          Total: {formatCurrency(total)}
        </p>
        <Button
          variant="primary"
          onClick={handleBuy}
          disabled={items.length === 0}
          isLoading={isSubmitting}
          loadingText="Reserving..."
        >
          {isLoggedIn ? "Reserve Tickets" : "Sign in to Reserve"}
        </Button>
      </div>
    </div>
  );
}
