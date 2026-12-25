"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Calendar,
  Clock,
  CreditCard,
  Mail,
  MapPin,
  QrCode,
  ShieldCheck,
  Ticket,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { OrderResponse } from "@/types";
import { confirmOrder, cancelOrder } from "@/lib/api/orders";
import { getErrorMessage, resolveMediaUrl } from "@/lib/api/client";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { OrderStatusBadge } from "./OrderStatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface OrderViewProps {
  order: OrderResponse;
}

type PaymentMethod = "card" | "bog" | "tbc";

function useCountdown(
  expiresInSeconds: number | null | undefined,
  expiresAt: string | null,
  enabled: boolean
) {
  const [remainingSec, setRemainingSec] = useState<number | null>(() => {
    if (!enabled) return null;
    if (typeof expiresInSeconds === "number") {
      return Math.max(0, expiresInSeconds);
    }
    if (!expiresAt) return null;
    // Fallback: treat timezone-naive ISO timestamp from backend as UTC
    const normalized = /(?:Z|[+-]\d{2}:\d{2})$/.test(expiresAt)
      ? expiresAt
      : `${expiresAt}Z`;
    return Math.max(0, Math.ceil((new Date(normalized).getTime() - Date.now()) / 1000));
  });

  useEffect(() => {
    if (!enabled) {
      setRemainingSec(null);
      return;
    }

    let deadlineMs: number | null = null;
    if (typeof expiresInSeconds === "number") {
      deadlineMs = Date.now() + Math.max(0, expiresInSeconds) * 1000;
    } else if (expiresAt) {
      const normalized = /(?:Z|[+-]\d{2}:\d{2})$/.test(expiresAt)
        ? expiresAt
        : `${expiresAt}Z`;
      deadlineMs = new Date(normalized).getTime();
    }

    if (deadlineMs === null || Number.isNaN(deadlineMs)) {
      setRemainingSec(null);
      return;
    }

    const target = deadlineMs;
    const tick = () => setRemainingSec(Math.max(0, Math.ceil((target - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresInSeconds, expiresAt, enabled]);

  if (remainingSec === null) return { expired: false, formatted: null };
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return {
    expired: remainingSec <= 0,
    formatted: `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`,
  };
}

export default function OrderView({ order: initialOrder }: OrderViewProps) {
  const [order, setOrder] = useState<OrderResponse>(initialOrder);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [isConfirming, setIsConfirming] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDraft = order.status === "DRAFT";
  const { expired, formatted: countdown } = useCountdown(
    order.expiresInSeconds,
    order.expiresAt,
    isDraft
  );
  const imageUrl = resolveMediaUrl(order.eventThumbnailUrl);

  const handleConfirm = async () => {
    setIsConfirming(true);
    setError(null);
    try {
      const updated = await confirmOrder(order.id);
      setOrder(updated);
      toast.success("Order confirmed! Your QR tickets are ready.");
    } catch (err) {
      const msg = getErrorMessage(err, "Could not confirm order. Please try again.");
      setError(msg);
      toast.error(msg);
    } finally {
      setIsConfirming(false);
    }
  };

  const handleCancel = async () => {
    setIsCancelling(true);
    setError(null);
    try {
      const updated = await cancelOrder(order.id);
      setOrder(updated);
      setShowCancelModal(false);
      toast.success("Reservation cancelled and tickets released.");
    } catch (err) {
      const msg = getErrorMessage(err, "Could not cancel order. Please try again.");
      setError(msg);
      toast.error(msg);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to My Orders</span>
        </Link>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {isDraft ? "Complete Checkout" : "Order Summary"}
            </h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="font-mono text-xs text-muted-foreground mt-1 tabular-nums">
            {order.orderNumber} · Created {formatDate(order.createdAt)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Event & Itemized Receipt + Tickets */}
        <div className="lg:col-span-7 space-y-6">
          {/* Event Banner Card */}
          {order.eventTitle && (
            <div className="riso-card p-4 flex items-center gap-4">
              <div className="relative h-16 w-24 shrink-0 rounded-[var(--radius-sm)] overflow-hidden bg-muted border border-border">
                {imageUrl ? (
                  <Image
                    src={imageUrl}
                    alt={order.eventTitle}
                    fill
                    sizes="100px"
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-card-dark text-card/60">
                    <Ticket className="h-5 w-5" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                {order.eventId ? (
                  <Link
                    href={`/events/${order.eventId}`}
                    className="font-bold text-base text-foreground hover:text-primary transition-colors line-clamp-1"
                  >
                    {order.eventTitle}
                  </Link>
                ) : (
                  <p className="font-bold text-base text-foreground line-clamp-1">
                    {order.eventTitle}
                  </p>
                )}
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {order.eventDate && (
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDate(order.eventDate)}
                    </span>
                  )}
                  {order.locationName && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {order.locationName}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Itemized Receipt */}
          <div className="riso-card overflow-hidden">
            <div className="px-5 py-3.5 bg-popover border-b border-border flex items-center justify-between">
              <h2 className="text-sm font-bold">Order Items</h2>
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                {order.contactEmail}
              </span>
            </div>

            <div className="divide-y divide-border">
              {order.items.map((item) => (
                <div
                  key={item.ticketTypeId}
                  className="px-5 py-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-semibold text-sm">{item.ticketTypeName}</p>
                    <p className="font-mono text-xs text-muted-foreground tabular-nums mt-0.5">
                      {item.quantity} × {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                  <p className="font-mono text-sm font-bold tabular-nums">
                    {formatCurrency(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>

            <div className="px-5 py-4 bg-popover border-t border-dashed border-border space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(order.subTotalAmount)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Service fee</span>
                <span className="font-mono tabular-nums">₾0.00</span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-border">
                <span className="font-bold text-sm">Total</span>
                <span className="font-mono text-xl font-bold tabular-nums">
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Issued Tickets */}
          {(order.status === "CONFIRMED" || order.status === "COMPLETED") &&
            order.tickets.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">
                    Issued Tickets ({order.tickets.length})
                  </h2>
                  <Link
                    href="/tickets"
                    className="text-xs font-semibold text-secondary hover:underline"
                  >
                    Open full wallet
                  </Link>
                </div>

                <div className="space-y-2.5">
                  {order.tickets.map((ticket) => (
                    <Link
                      key={ticket.id}
                      href={`/tickets/${ticket.id}`}
                      className="group riso-card-interactive p-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="h-10 w-10 rounded-[var(--radius)] bg-popover border border-border flex items-center justify-center text-foreground shrink-0">
                          <QrCode className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm group-hover:text-primary transition-colors truncate">
                            {ticket.ticketTypeName}
                          </p>
                          <p className="font-mono text-xs text-muted-foreground tabular-nums truncate">
                            {ticket.ticketNumber}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <Badge
                          variant={ticket.status === "VALID" ? "secondary" : "muted"}
                        >
                          {ticket.status}
                        </Badge>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground group-hover:text-primary">
                          <span className="hidden sm:inline">View pass</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
        </div>

        {/* Right: Checkout Action Panel or Status Summary */}
        <aside className="lg:col-span-5 space-y-4">
          {isDraft ? (
            <div className="riso-card overflow-hidden">
              {/* Countdown Header */}
              <div
                className={`px-5 py-3.5 border-b border-border flex items-center justify-between ${
                  expired ? "bg-destructive/10" : "bg-card-dark text-card"
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-medium">
                  <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {expired ? "Reservation expired" : "Tickets held for"}
                  </span>
                </div>
                {countdown && (
                  <span
                    className={`font-mono text-base font-bold tabular-nums ${
                      expired ? "text-destructive" : "text-accent"
                    }`}
                  >
                    {countdown}
                  </span>
                )}
              </div>

              <div className="p-5 space-y-5">
                {expired ? (
                  <div className="space-y-4 text-center py-2">
                    <AlertTriangle
                      className="h-8 w-8 text-destructive mx-auto"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <p className="font-bold text-base">Your hold has expired</p>
                      <p className="text-xs text-muted-foreground">
                        Reserved tickets are released after 10 minutes. Select your
                        tickets again to start a new reservation.
                      </p>
                    </div>
                    {order.eventId ? (
                      <Link
                        href={`/events/${order.eventId}`}
                        className={buttonClasses({ variant: "primary", fullWidth: true })}
                      >
                        Return to Event
                      </Link>
                    ) : (
                      <Link
                        href="/"
                        className={buttonClasses({ variant: "primary", fullWidth: true })}
                      >
                        Browse Events
                      </Link>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Simulated Payment Method Selector */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Payment Method
                        </p>
                        <Badge variant="default">Demo Mode</Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: "card" as const, label: "Card" },
                          { id: "bog" as const, label: "BOG Pay" },
                          { id: "tbc" as const, label: "TBC Pay" },
                        ].map((m) => {
                          const active = paymentMethod === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setPaymentMethod(m.id)}
                              className={`h-10 rounded-[var(--radius)] border text-xs font-semibold transition-colors cursor-pointer ${
                                active
                                  ? "border-foreground bg-card-dark text-card"
                                  : "border-border bg-popover text-foreground hover:border-foreground/40"
                              }`}
                            >
                              {m.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="rounded-[var(--radius)] border border-border bg-popover p-3.5 text-xs text-muted-foreground flex items-start gap-2.5">
                        <CreditCard
                          className="h-4 w-4 shrink-0 mt-0.5 text-foreground"
                          aria-hidden="true"
                        />
                        <p className="leading-relaxed">
                          Simulated checkout enabled — clicking pay confirms your
                          reservation and issues signed QR tickets immediately without
                          charging a real card.
                        </p>
                      </div>
                    </div>

                    {error && (
                      <div
                        role="alert"
                        className="p-3 rounded-[var(--radius)] border border-destructive/30 bg-destructive/5 text-xs font-medium text-destructive"
                      >
                        {error}
                      </div>
                    )}

                    <div className="space-y-2.5">
                      <Button
                        variant="primary"
                        size="lg"
                        fullWidth
                        onClick={handleConfirm}
                        isLoading={isConfirming}
                        loadingText="Confirming & issuing QR passes..."
                      >
                        Pay {formatCurrency(order.totalAmount)} &amp; Issue Tickets
                      </Button>

                      <Button
                        variant="outline"
                        fullWidth
                        onClick={() => setShowCancelModal(true)}
                        disabled={isConfirming}
                      >
                        Cancel Reservation
                      </Button>
                    </div>

                    <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
                      <span>QR passes emailed to {order.contactEmail}</span>
                    </p>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="riso-card p-6 space-y-4">
              {order.status === "CONFIRMED" || order.status === "COMPLETED" ? (
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-full bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base">Order Confirmed</h2>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                      Your QR tickets have been issued and sent to{" "}
                      <span className="font-mono text-foreground">
                        {order.contactEmail}
                      </span>
                      .
                    </p>
                  </div>
                </div>
              ) : (
                <div>
                  <h2 className="font-bold text-base">Order {order.status}</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    This reservation is no longer active and any held tickets have been
                    returned to inventory.
                  </p>
                </div>
              )}

              <div className="pt-2 space-y-2">
                {order.tickets.length > 0 && (
                  <Link
                    href="/tickets"
                    className={buttonClasses({ variant: "primary", fullWidth: true })}
                  >
                    Open Ticket Wallet
                  </Link>
                )}
                <Link
                  href="/"
                  className={buttonClasses({ variant: "outline", fullWidth: true })}
                >
                  Browse More Events
                </Link>
              </div>
            </div>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={showCancelModal}
        title="Cancel this reservation?"
        description="Your held tickets will be released immediately so other attendees can book them."
        confirmLabel="Cancel Reservation"
        cancelLabel="Keep Hold"
        destructive
        isLoading={isCancelling}
        onConfirm={handleCancel}
        onCancel={() => setShowCancelModal(false)}
      />
    </div>
  );
}
