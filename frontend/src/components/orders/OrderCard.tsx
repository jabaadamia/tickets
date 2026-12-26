import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Calendar, MapPin, Ticket } from "lucide-react";
import { OrderResponse } from "@/types";
import { resolveMediaUrl } from "@/lib/api/client";
import { formatCurrency, formatShortDate } from "@/lib/formatters";
import { OrderStatusBadge } from "./OrderStatusBadge";

interface OrderCardProps {
  order: OrderResponse;
}

export default function OrderCard({ order }: OrderCardProps) {
  const totalTickets = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const imageUrl = resolveMediaUrl(order.eventThumbnailUrl);

  return (
    <Link
      href={`/orders/${order.id}`}
      className="group riso-card-interactive p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
    >
      {/* Thumbnail */}
      <div className="relative h-20 w-full sm:w-28 shrink-0 rounded-[var(--radius-sm)] overflow-hidden bg-muted border border-border">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={order.eventTitle ?? order.orderNumber}
            fill
            sizes="120px"
            unoptimized
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-card-dark text-card/60">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Details */}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {order.orderNumber}
          </span>
        </div>

        <h2 className="font-bold text-base text-foreground group-hover:text-primary transition-colors truncate">
          {order.eventTitle ?? `Order ${order.orderNumber}`}
        </h2>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {order.eventDate && (
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {formatShortDate(order.eventDate)}
            </span>
          )}
          {order.locationName && (
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {order.locationName}
            </span>
          )}
          <span>
            {totalTickets} {totalTickets === 1 ? "ticket" : "tickets"}
          </span>
        </div>
      </div>

      {/* Price & Action */}
      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-border shrink-0">
        <p className="font-mono text-lg font-bold tabular-nums text-foreground">
          {formatCurrency(order.totalAmount)}
        </p>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
          <span>
            {order.status === "DRAFT" || order.status === "PENDING"
              ? "Complete checkout"
              : order.status === "CONFIRMED"
              ? "View tickets"
              : "Order details"}
          </span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}
