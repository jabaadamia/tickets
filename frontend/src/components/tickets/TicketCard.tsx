import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Calendar, MapPin, QrCode, Ticket } from "lucide-react";
import { TicketResponse } from "@/types";
import { resolveMediaUrl } from "@/lib/api/client";
import { extractOrderNumber, formatShortDate, formatTime } from "@/lib/formatters";
import { Badge } from "@/components/ui/Badge";

interface TicketCardProps {
  ticket: TicketResponse;
}

export default function TicketCard({ ticket }: TicketCardProps) {
  const imageUrl = resolveMediaUrl(ticket.eventThumbnailUrl);
  const orderNumber = extractOrderNumber(ticket.ticketNumber, ticket.orderNumber);
  const isValid = ticket.status === "VALID";

  return (
    <Link
      href={`/tickets/${ticket.id}`}
      className="group riso-card-interactive overflow-hidden flex flex-col sm:flex-row"
    >
      {/* Left cover thumbnail */}
      <div className="relative h-36 sm:h-auto sm:w-40 shrink-0 bg-card-dark border-b sm:border-b-0 sm:border-r border-border">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={ticket.eventTitle ?? ticket.ticketTypeName}
            fill
            sizes="160px"
            unoptimized
            className={`object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
              !isValid ? "grayscale opacity-75" : ""
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-card/60">
            <Ticket className="h-7 w-7" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Center pass details */}
      <div className="p-4 sm:p-5 flex-1 min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isValid ? "secondary" : "muted"}>
            {isValid ? "Valid Pass" : "Used"}
          </Badge>
          <span className="text-xs font-semibold text-primary">
            {ticket.ticketTypeName}
          </span>
        </div>

        <h2 className="font-bold text-base sm:text-lg text-foreground group-hover:text-primary transition-colors line-clamp-1">
          {ticket.eventTitle ?? ticket.ticketTypeName}
        </h2>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {ticket.eventDate && (
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {formatShortDate(ticket.eventDate)} · {formatTime(ticket.eventDate)}
            </span>
          )}
          {ticket.locationName && (
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {ticket.locationName}
              {ticket.locationCity ? `, ${ticket.locationCity}` : ""}
            </span>
          )}
        </div>

        <p className="font-mono text-[11px] text-muted-foreground pt-1 tabular-nums truncate">
          {ticket.ticketNumber}
          {orderNumber ? ` · ${orderNumber}` : ""}
        </p>
      </div>

      {/* Right perforated QR stub */}
      <div className="px-4 py-3.5 sm:px-5 sm:w-36 shrink-0 border-t sm:border-t-0 sm:border-l border-dashed border-border bg-popover flex sm:flex-col items-center justify-between sm:justify-center gap-2 text-center">
        <div className="h-10 w-10 rounded-[var(--radius)] bg-card border border-border flex items-center justify-center text-foreground">
          <QrCode className="h-5 w-5" aria-hidden="true" />
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
          <span>Open pass</span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}
