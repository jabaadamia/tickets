"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Receipt } from "lucide-react";
import { getMyOrderById } from "@/lib/api/orders";
import { OrderResponse } from "@/types";
import OrderView from "@/components/orders/OrderView";
import { AuthGuard } from "@/components/ui/AuthGuard";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";

function OrderDetailContent() {
  const params = useParams();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const id = Number(rawId);
  const isValidId = Number.isInteger(id) && id > 0;

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [isLoading, setIsLoading] = useState(isValidId);
  const [notFound, setNotFound] = useState(!isValidId);

  useEffect(() => {
    if (!isValidId) return;
    let isMounted = true;

    getMyOrderById(id)
      .then((data) => {
        if (isMounted) setOrder(data);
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
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="lg:col-span-7 h-72" />
          <Skeleton className="lg:col-span-5 h-72" />
        </div>
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          icon={<Receipt className="h-6 w-6 text-muted-foreground" aria-hidden="true" />}
          title="Order not found"
          description="We couldn't find this order under your account."
          action={
            <Link href="/orders" className={buttonClasses({ variant: "primary" })}>
              Back to My Orders
            </Link>
          }
        />
      </div>
    );
  }

  return <OrderView order={order} />;
}

export default function OrderPage() {
  return (
    <AuthGuard>
      <Suspense
        fallback={
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-72 w-full" />
          </div>
        }
      >
        <OrderDetailContent />
      </Suspense>
    </AuthGuard>
  );
}
