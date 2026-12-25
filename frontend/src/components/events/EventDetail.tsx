import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  ExternalLink,
  User as UserIcon,
  Ticket,
} from "lucide-react";
import { Event, TicketTypeResponse } from "@/types";
import { resolveMediaUrl } from "@/lib/api/client";
import { formatDate, formatShortDate, formatTime } from "@/lib/formatters";
import Category from "@/components/Category";
import TicketTypeSelector from "@/components/orders/TicketTypeSelector";

interface EventDetailProps {
  event: Event;
  ticketTypes: TicketTypeResponse[];
}

export default function EventDetail({ event, ticketTypes }: EventDetailProps) {
  const imageUrl = resolveMediaUrl(event.thumbnailUrl);
  const hasCoords =
    typeof event.location.latitude === "number" &&
    typeof event.location.longitude === "number" &&
    Math.abs(event.location.latitude) <= 90 &&
    Math.abs(event.location.longitude) <= 180;

  const locationUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${event.location.latitude},${event.location.longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${event.location.name} ${event.location.address} ${event.location.city}`
      )}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to all events</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Event Column */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          {/* Cover Poster */}
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-lg)] border border-border bg-card-dark">
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={event.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 66vw"
                unoptimized
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Ticket className="h-14 w-14 text-card/30" aria-hidden="true" />
              </div>
            )}
          </div>

          {/* Title & Meta */}
          <div className="space-y-3">
            {event.categories && event.categories.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {event.categories.map((c) => (
                  <Category key={c.name} category={c.name} />
                ))}
              </div>
            )}

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              {event.title}
            </h1>

            {event.organizer?.username && (
              <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <UserIcon className="h-4 w-4" aria-hidden="true" />
                <span>
                  Organized by{" "}
                  <strong className="font-semibold text-foreground">
                    {event.organizer.username}
                  </strong>
                </span>
              </p>
            )}
          </div>

          {/* Date & Venue Details Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="riso-card p-4 flex items-start gap-3.5">
              <div className="shrink-0 h-10 w-10 rounded-[var(--radius)] bg-popover border border-border flex items-center justify-center text-primary">
                <Calendar className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Date & Time
                </p>
                <p className="font-semibold text-sm mt-0.5 tabular-nums">
                  {formatShortDate(event.date)}
                </p>
                <p className="font-mono text-xs text-muted-foreground tabular-nums mt-0.5">
                  Doors / Start · {formatTime(event.date)}
                </p>
              </div>
            </div>

            <div className="riso-card p-4 flex items-start gap-3.5">
              <div className="shrink-0 h-10 w-10 rounded-[var(--radius)] bg-popover border border-border flex items-center justify-center text-secondary">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground">Venue</p>
                <p className="font-semibold text-sm mt-0.5 truncate">
                  {event.location.name}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {event.location.address}
                  {event.location.city ? `, ${event.location.city}` : ""}
                </p>
                <a
                  href={locationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline mt-1.5"
                >
                  <span>View on Google Maps</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* About Section */}
          <div className="riso-card p-6 space-y-3">
            <h2 className="text-lg font-bold">About this event</h2>
            <p className="text-sm sm:text-base text-foreground/85 leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
            <p className="pt-2 text-xs font-mono text-muted-foreground">
              Scheduled for {formatDate(event.date)}
            </p>
          </div>
        </div>

        {/* Sticky Ticket Purchase Sidebar */}
        <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24">
          <TicketTypeSelector ticketTypes={ticketTypes} eventId={event.id} />
        </aside>
      </div>
    </div>
  );
}
