import React from "react";
import { OrderStatus } from "@/types";
import { Badge, BadgeVariant } from "@/components/ui/Badge";

const STATUS_META: Record<OrderStatus, { label: string; variant: BadgeVariant }> = {
  DRAFT: { label: "Reserved", variant: "primary" },
  PENDING: { label: "Pending", variant: "secondary" },
  CONFIRMED: { label: "Confirmed", variant: "dark" },
  COMPLETED: { label: "Completed", variant: "dark" },
  CANCELLED: { label: "Cancelled", variant: "muted" },
  REFUNDED: { label: "Refunded", variant: "destructive" },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = STATUS_META[status] ?? { label: status, variant: "muted" as BadgeVariant };
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}
