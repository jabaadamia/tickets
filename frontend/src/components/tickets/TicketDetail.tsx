"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Maximize2,
  Printer,
  X,
  ExternalLink,
} from "lucide-react";
import { TicketResponse } from "@/types";
import { resolveMediaUrl } from "@/lib/api/client";
import { extractOrderNumber, formatDate } from "@/lib/formatters";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { PerforatedDivider } from "@/components/ui/Card";

interface TicketDetailProps {
  ticket: TicketResponse;
}

export default function TicketDetail({ ticket }: TicketDetailProps) {
  const [fullscreenQr, setFullscreenQr] = useState(false);
  const orderNumber = extractOrderNumber(ticket.ticketNumber, ticket.orderNumber);
  const imageUrl = resolveMediaUrl(ticket.eventThumbnailUrl);
  const isValid = ticket.status === "VALID";

  useEffect(() => {
    if (!fullscreenQr) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreenQr(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [fullscreenQr]);

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-8 space-y-5">
      <div className="flex items-center justify-between">
        <Link
          href="/tickets"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to My Tickets</span>
        </Link>
        {ticket.eventId && (
          <Link
            href={`/events/${ticket.eventId}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
          >
            <span>Event page</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        )}
      </div>

      {/* Physical Pass Card */}
      <article className="riso-card overflow-hidden">
        {/* Top dark editorial banner */}
        <div className="relative bg-card-dark text-card p-6 overflow-hidden">
          {imageUrl && (
            <Image
              src={imageUrl}
              alt={ticket.eventTitle ?? ticket.ticketTypeName}
              fill
              sizes="512px"
              unoptimized
              className="object-cover opacity-30"
            />
          )}
          <div className="relative z-10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-widest text-card/75">
                Admit One · Ticketebi
              </span>
              <Badge variant={isValid ? "accent" : "muted"}>
                {isValid ? "VALID" : "USED"}
              </Badge>
            </div>

            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-card leading-snug">
                {ticket.eventTitle ?? ticket.ticketTypeName}
              </h1>
              <p className="text-sm font-medium text-primary mt-1">
                {ticket.ticketTypeName}
              </p>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-card/85 pt-1">
              {ticket.eventDate && (
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  {formatDate(ticket.eventDate)}
                </span>
              )}
              {ticket.locationName && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  {ticket.locationName}
                  {ticket.locationCity ? `, ${ticket.locationCity}` : ""}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* QR Code Body */}
        <div className="p-6 text-center">
          <div className="inline-block p-4 rounded-[var(--radius)] border border-border bg-card">
            <QRCodeSVG
              value={ticket.qrCode}
              size={224}
              bgColor="var(--card)"
              fgColor="var(--foreground)"
              level="M"
            />
          </div>

          <p className="font-mono text-xs font-semibold text-foreground mt-3 tabular-nums">
            {ticket.ticketNumber}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Present this QR code at the venue entrance for check-in.
          </p>

          <PerforatedDivider />

          <dl className="text-left space-y-2.5 text-sm">
            {orderNumber && (
              <div className="flex justify-between gap-4">
                <dt className="text-xs text-muted-foreground">Order Number</dt>
                <dd className="font-mono text-xs font-medium tabular-nums">
                  {orderNumber}
                </dd>
              </div>
            )}
            {ticket.seatInfo && (
              <div className="flex justify-between gap-4">
                <dt className="text-xs text-muted-foreground">Seat</dt>
                <dd className="font-mono text-xs font-medium">{ticket.seatInfo}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-xs text-muted-foreground">Attendee Email</dt>
              <dd className="font-mono text-xs font-medium break-all text-right">
                {ticket.email}
              </dd>
            </div>
            {ticket.checkedInAt && (
              <div className="flex justify-between gap-4">
                <dt className="text-xs text-muted-foreground">Checked In</dt>
                <dd className="font-mono text-xs font-medium tabular-nums">
                  {formatDate(ticket.checkedInAt)}
                </dd>
              </div>
            )}
          </dl>

          {/* Actions */}
          <div className="mt-6 pt-4 border-t border-border grid grid-cols-2 gap-2.5 print:hidden">
            <Button
              variant="primary"
              size="sm"
              fullWidth
              onClick={() => setFullscreenQr(true)}
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fullscreen QR</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              fullWidth
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print / PDF</span>
            </Button>
          </div>
        </div>
      </article>

      {/* High-contrast Fullscreen Scanner Modal */}
      {fullscreenQr && (
        <div
          className="fixed inset-0 z-50 bg-card flex flex-col items-center justify-center p-6 text-center"
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen ticket QR code"
        >
          <button
            type="button"
            onClick={() => setFullscreenQr(false)}
            aria-label="Close fullscreen QR"
            className={buttonClasses({
              variant: "outline",
              size: "sm",
              className: "fixed top-5 right-5",
            })}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Close</span>
          </button>

          <div className="space-y-4 max-w-sm">
            <div>
              <p className="font-bold text-lg text-foreground">
                {ticket.eventTitle ?? ticket.ticketTypeName}
              </p>
              <p className="text-sm font-medium text-primary">
                {ticket.ticketTypeName}
              </p>
            </div>

            <div className="inline-block p-5 rounded-[var(--radius-lg)] border border-border bg-card">
              <QRCodeSVG
                value={ticket.qrCode}
                size={280}
                bgColor="var(--card)"
                fgColor="var(--foreground)"
                level="M"
              />
            </div>

            <p className="font-mono text-sm font-bold text-foreground tabular-nums">
              {ticket.ticketNumber}
            </p>
            <p className="text-xs text-muted-foreground">
              Increase screen brightness if scanning in a dimly lit venue.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
