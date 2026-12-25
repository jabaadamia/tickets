"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Calendar,
  ExternalLink,
  MapPin,
  Plus,
  QrCode,
  RotateCcw,
  Settings2,
  Ticket,
} from "lucide-react";
import { getMyEvents } from "@/lib/api/events";
import { getErrorMessage, resolveMediaUrl } from "@/lib/api/client";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { Event } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";

export default function OrganizerEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const myEvents = await getMyEvents();
      setEvents(myEvents);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to fetch your events."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  const stats = useMemo(() => {
    const now = Date.now();
    const upcoming = events.filter((e) => new Date(e.date).getTime() >= now).length;
    const totalAvailable = events.reduce(
      (sum, e) => sum + (e.availableTickets ?? 0),
      0
    );
    return { total: events.length, upcoming, totalAvailable };
  }, [events]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">My Events</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Publish events, configure ticket tiers, and track live availability.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/organizer/check-in"
            className={buttonClasses({ variant: "outline", size: "md" })}
          >
            <QrCode className="h-4 w-4" aria-hidden="true" />
            <span>QR Check-In</span>
          </Link>
          <Link
            href="/organizer/events/new"
            className={buttonClasses({ variant: "primary", size: "md" })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Event</span>
          </Link>
        </div>
      </div>

      {/* Summary metrics */}
      {!loading && !error && events.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="riso-card p-5">
            <p className="text-xs font-medium text-muted-foreground">Total Events</p>
            <p className="font-mono text-2xl font-bold tabular-nums mt-1">
              {stats.total}
            </p>
          </div>
          <div className="riso-card p-5">
            <p className="text-xs font-medium text-muted-foreground">Upcoming</p>
            <p className="font-mono text-2xl font-bold tabular-nums mt-1 text-secondary">
              {stats.upcoming}
            </p>
          </div>
          <div className="riso-card p-5">
            <p className="text-xs font-medium text-muted-foreground">
              Available Tickets
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums mt-1">
              {stats.totalAvailable.toLocaleString()}
            </p>
          </div>
        </div>
      )}

      {/* Event list */}
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : error ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6 text-destructive" aria-hidden="true" />}
          title="Could not load your events"
          description={error}
          action={
            <Button variant="outline" onClick={fetchEvents}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          }
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6 text-muted-foreground" aria-hidden="true" />}
          title="No events created yet"
          description="Create your first event, add ticket tiers, and start selling digital QR passes."
          action={
            <Link
              href="/organizer/events/new"
              className={buttonClasses({ variant: "primary" })}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Your First Event</span>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {events.map((event) => {
            const imageUrl = resolveMediaUrl(event.thumbnailUrl);
            const isPast = new Date(event.date).getTime() < Date.now();
            return (
              <div
                key={event.id}
                className="riso-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center gap-4"
              >
                <div className="relative h-32 md:h-24 w-full md:w-40 shrink-0 rounded-[var(--radius-sm)] overflow-hidden bg-card-dark border border-border">
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={event.title}
                      fill
                      sizes="160px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-card/50">
                      <Ticket className="h-6 w-6" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={isPast ? "muted" : "secondary"}>
                      {isPast ? "Past" : "Upcoming"}
                    </Badge>
                    {event.categories?.slice(0, 2).map((c) => (
                      <Badge key={c.name} variant="default">
                        {c.name}
                      </Badge>
                    ))}
                  </div>

                  <h2 className="font-bold text-lg text-foreground truncate">
                    {event.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDate(event.date)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {event.location.name}, {event.location.city}
                    </span>
                    <span className="font-mono tabular-nums text-foreground font-medium">
                      {event.minPrice !== null && event.minPrice !== undefined
                        ? `From ${formatCurrency(event.minPrice)}`
                        : "No tiers yet"}
                      {" · "}
                      {event.availableTickets ?? 0} available
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-border shrink-0">
                  <Link
                    href={`/events/${event.id}`}
                    className={buttonClasses({ variant: "outline", size: "sm" })}
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Public Page</span>
                  </Link>
                  <Link
                    href={`/organizer/events/${event.id}`}
                    className={buttonClasses({ variant: "primary", size: "sm" })}
                  >
                    <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Manage</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
