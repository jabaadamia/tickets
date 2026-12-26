"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Receipt, Ticket, RotateCcw } from "lucide-react";
import { getMyOrders } from "@/lib/api/orders";
import { getErrorMessage } from "@/lib/api/client";
import { OrderResponse, OrderStatus } from "@/types";
import OrderCard from "@/components/orders/OrderCard";
import { AuthGuard } from "@/components/ui/AuthGuard";
import { Button, buttonClasses } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";

type OrderFilter = "ALL" | "DRAFT" | "CONFIRMED" | "CANCELLED";

function matchesFilter(status: OrderStatus, filter: OrderFilter): boolean {
  if (filter === "ALL") return true;
  if (filter === "DRAFT") return status === "DRAFT" || status === "PENDING";
  if (filter === "CONFIRMED") return status === "CONFIRMED" || status === "COMPLETED";
  if (filter === "CANCELLED") return status === "CANCELLED" || status === "REFUNDED";
  return status === filter;
}

function MyOrdersContent() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [filter, setFilter] = useState<OrderFilter>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getMyOrders();
      setOrders(data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your orders."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const counts = useMemo(
    () => ({
      ALL: orders.length,
      DRAFT: orders.filter(
        (o) => o.status === "DRAFT" || o.status === "PENDING"
      ).length,
      CONFIRMED: orders.filter(
        (o) => o.status === "CONFIRMED" || o.status === "COMPLETED"
      ).length,
      CANCELLED: orders.filter(
        (o) => o.status === "CANCELLED" || o.status === "REFUNDED"
      ).length,
    }),
    [orders]
  );

  const filteredOrders = useMemo(
    () => orders.filter((o) => matchesFilter(o.status, filter)),
    [orders, filter]
  );

  const tabs: { key: OrderFilter; label: string }[] = [
    { key: "ALL", label: "All" },
    { key: "DRAFT", label: "Reserved" },
    { key: "CONFIRMED", label: "Confirmed" },
    { key: "CANCELLED", label: "Cancelled" },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">My Orders</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track active reservations, completed purchases, and receipts.
          </p>
        </div>
        <Link
          href="/tickets"
          className={buttonClasses({ variant: "outline", size: "sm" })}
        >
          <Ticket className="h-4 w-4" aria-hidden="true" />
          <span>My Ticket Wallet</span>
        </Link>
      </div>

      {/* Filter tabs */}
      {!isLoading && !error && orders.length > 0 && (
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
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : error ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6 text-destructive" aria-hidden="true" />}
          title="Could not load orders"
          description={error}
          action={
            <Button variant="outline" onClick={loadOrders}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          }
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6 text-muted-foreground" aria-hidden="true" />}
          title="No orders yet"
          description="When you reserve or purchase tickets for an event, your orders and receipts will show up here."
          action={
            <Link href="/" className={buttonClasses({ variant: "primary" })}>
              Explore Upcoming Events
            </Link>
          }
        />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          title="No orders in this filter"
          description="Try selecting another order status tab above."
          action={
            <Button variant="outline" onClick={() => setFilter("ALL")}>
              Show all orders
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function MyOrdersPage() {
  return (
    <AuthGuard>
      <MyOrdersContent />
    </AuthGuard>
  );
}
