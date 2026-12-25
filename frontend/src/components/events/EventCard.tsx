import React from "react";
import Image from "next/image";
import Link from "next/link";
import { MapPin, Clock, ArrowRight, Ticket } from "lucide-react";
import { Event } from "@/types";
import { resolveMediaUrl } from "@/lib/api/client";
import { formatCurrency, formatDateStamp } from "@/lib/formatters";

interface EventCardProps {
  event: Event;
}

export default function EventCard({ event }: EventCardProps) {
  const imageUrl = resolveMediaUrl(event.thumbnailUrl);
  const dateStamp = formatDateStamp(event.date);
  const available = event.availableTickets ?? null;
  const isSoldOut = available !== null && available === 0 && event.minPrice !== null;
  const isLowStock = available !== null && available > 0 && available <= 30;
  const categoryNames = event.categories?.map((c) => c.name).slice(0, 2) ?? [];

  return (
    <Link
      href={`/events/${event.id}`}
      className="group riso-card-interactive overflow-hidden flex flex-col h-full"
    >
      {/* 16:9 Cover */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted border-b border-border">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={event.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            unoptimized
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-card-dark text-card/70 gap-2">
            <Ticket className="h-8 w-8 text-primary" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-widest">
              {event.location.city}
            </span>
          </div>
        )}

        {/* Date pill */}
        <div className="absolute top-3 left-3 bg-card/95 backdrop-blur-xs border border-border rounded-[var(--radius-sm)] px-2.5 py-1 text-center shadow-xs">
          <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-primary leading-none">
            {dateStamp.month}
          </span>
          <span className="block font-mono text-base font-bold text-foreground leading-tight tabular-nums">
            {dateStamp.day}
          </span>
        </div>

        {/* Availability pill (only when notable) */}
        {isSoldOut ? (
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-card-dark/90 text-card font-mono text-[11px] font-medium">
            Sold out
          </span>
        ) : isLowStock ? (
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-primary text-primary-foreground font-mono text-[11px] font-medium">
            {available} left
          </span>
        ) : null}
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col">
        {categoryNames.length > 0 && (
          <p className="text-xs font-medium text-primary mb-1.5">
            {categoryNames.join(" · ")}
          </p>
        )}

        <h3 className="text-lg font-bold leading-snug text-foreground group-hover:text-primary transition-colors line-clamp-2">
          {event.title}
        </h3>

        <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
          <p className="flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate">
              {event.location.name}
              {event.location.city ? `, ${event.location.city}` : ""}
            </span>
          </p>
          <p className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
            <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span>
              {dateStamp.month} {dateStamp.day}, {dateStamp.year} · {dateStamp.time}
            </span>
          </p>
        </div>

        {/* Footer price & CTA */}
        <div className="mt-auto pt-4 border-t border-border/80 flex items-center justify-between gap-3">
          <div>
            {event.minPrice !== null && event.minPrice !== undefined ? (
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-muted-foreground">From</span>
                <span className="font-mono text-base font-bold text-foreground tabular-nums">
                  {formatCurrency(event.minPrice)}
                </span>
              </div>
            ) : (
              <span className="text-xs font-medium text-muted-foreground">
                Tickets TBA
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
            <span>View event</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}
