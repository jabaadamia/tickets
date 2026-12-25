"use client";

import React from "react";
import { QRCodeSVG } from "qrcode.react";
import { TicketResponse } from "@/types";
import { extractOrderNumber, formatDate } from "@/lib/formatters";
import { Badge } from "@/components/ui/Badge";
import { Card, PerforatedDivider } from "@/components/ui/Card";

interface TicketDetailProps {
  ticket: TicketResponse;
}

export default function TicketDetail({ ticket }: TicketDetailProps) {
  const orderNumber = extractOrderNumber(ticket.ticketNumber, ticket.orderNumber);

  return (
    <div className="max-w-md mx-auto px-4 py-8">
      <Card className="p-6 text-center overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            ADMIT ONE
          </span>
          <Badge variant={ticket.status === "VALID" ? "accent" : "muted"}>
            {ticket.status}
          </Badge>
        </div>

        {ticket.eventTitle && (
          <p className="text-lg font-bold leading-snug mb-1">{ticket.eventTitle}</p>
        )}
        <h1 className="font-mono text-sm uppercase tracking-wider text-secondary font-semibold mb-1">
          {ticket.ticketTypeName}
        </h1>
        <p className="font-mono text-xs text-muted-foreground tabular-nums mb-5">
          #{ticket.ticketNumber}
        </p>

        <div className="inline-block p-4 rounded-[var(--radius)] border border-foreground bg-card">
          <QRCodeSVG
            value={ticket.qrCode}
            size={220}
            bgColor="var(--card)"
            fgColor="var(--foreground)"
            level="M"
          />
        </div>

        <p className="text-xs text-muted-foreground mt-4">
          Present this QR pass at the entrance for door check-in.
        </p>

        <PerforatedDivider />

        <dl className="text-left space-y-2.5 text-sm">
          {ticket.eventDate && (
            <div className="flex justify-between gap-4">
              <dt className="font-mono text-xs uppercase text-muted-foreground">Date</dt>
              <dd className="font-mono text-xs font-medium tabular-nums text-right">
                {formatDate(ticket.eventDate)}
              </dd>
            </div>
          )}
          {ticket.locationName && (
            <div className="flex justify-between gap-4">
              <dt className="font-mono text-xs uppercase text-muted-foreground">Venue</dt>
              <dd className="text-xs font-medium text-right">
                {ticket.locationName}
                {ticket.locationCity ? `, ${ticket.locationCity}` : ""}
              </dd>
            </div>
          )}
          {orderNumber && (
            <div className="flex justify-between gap-4">
              <dt className="font-mono text-xs uppercase text-muted-foreground">Order</dt>
              <dd className="font-mono text-xs font-medium tabular-nums">{orderNumber}</dd>
            </div>
          )}
          {ticket.seatInfo && (
            <div className="flex justify-between gap-4">
              <dt className="font-mono text-xs uppercase text-muted-foreground">Seat</dt>
              <dd className="font-mono text-xs font-medium">{ticket.seatInfo}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <dt className="font-mono text-xs uppercase text-muted-foreground">Email</dt>
            <dd className="font-mono text-xs font-medium break-all text-right">
              {ticket.email}
            </dd>
          </div>
          {ticket.checkedInAt && (
            <div className="flex justify-between gap-4">
              <dt className="font-mono text-xs uppercase text-muted-foreground">Checked in</dt>
              <dd className="font-mono text-xs font-medium tabular-nums">
                {formatDate(ticket.checkedInAt)}
              </dd>
            </div>
          )}
        </dl>
      </Card>
    </div>
  );
}
