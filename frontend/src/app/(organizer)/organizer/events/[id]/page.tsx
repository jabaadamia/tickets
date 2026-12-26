"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  MapPin,
  QrCode,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteEvent,
  getEventById,
  getEventTicketTypes,
  updateEvent,
} from "@/lib/api/events";
import { getErrorMessage } from "@/lib/api/client";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { useAuth } from "@/context/AuthContext";
import { Event, EventRequest, TicketTypeResponse } from "@/types";
import EventEditorForm from "@/components/organizer/EventEditorForm";
import { CoverUploadCard } from "@/components/organizer/CoverUploadCard";
import { TicketTypesManager } from "@/components/organizer/TicketTypesManager";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";

type ManageTab = "tickets" | "details";

export default function OrganizerEventManagePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { username, isAdmin } = useAuth();
  const eventId = params.id;

  const [event, setEvent] = useState<Event | null>(null);
  const [ticketTypes, setTicketTypes] = useState<TicketTypeResponse[]>([]);
  const [activeTab, setActiveTab] = useState<ManageTab>("tickets");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setError("");
      const [eventData, tierData] = await Promise.all([
        getEventById(eventId),
        getEventTicketTypes(eventId),
      ]);
      setEvent(eventData);
      setTicketTypes(tierData);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load this event."));
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const metrics = useMemo(() => {
    const capacity = ticketTypes.reduce((s, t) => s + t.quantityTotal, 0);
    const sold = ticketTypes.reduce((s, t) => s + t.quantitySold, 0);
    const reserved = ticketTypes.reduce((s, t) => s + t.quantityReserved, 0);
    const available = ticketTypes.reduce((s, t) => s + t.availableQuantity, 0);
    const revenue = ticketTypes.reduce(
      (s, t) => s + t.quantitySold * t.price,
      0
    );
    return { capacity, sold, reserved, available, revenue };
  }, [ticketTypes]);

  const handleUpdateEvent = async (payload: EventRequest) => {
    await updateEvent(eventId, payload);
    await loadData();
    toast.success("Event details updated");
  };

  const handleDeleteEvent = async () => {
    setDeleting(true);
    try {
      await deleteEvent(eventId);
      toast.success("Event deleted");
      router.push("/organizer/events");
    } catch (err) {
      setShowDeleteModal(false);
      toast.error(getErrorMessage(err, "Failed to delete event."));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-10 w-80" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          icon={<Calendar className="h-6 w-6 text-destructive" aria-hidden="true" />}
          title="Event unavailable"
          description={error || "We couldn't find this event."}
          action={
            <Link
              href="/organizer/events"
              className={buttonClasses({ variant: "primary" })}
            >
              Back to My Events
            </Link>
          }
        />
      </div>
    );
  }

  const canManage =
    isAdmin || (username !== null && event.organizer?.username === username);

  if (!canManage) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          icon={<Calendar className="h-6 w-6 text-destructive" aria-hidden="true" />}
          title="You can’t manage this event"
          description="Only the event’s organizer or an administrator can view sales analytics and edit settings for this event."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href="/organizer/events"
                className={buttonClasses({ variant: "primary" })}
              >
                Back to My Events
              </Link>
              <Link
                href={`/events/${event.id}`}
                className={buttonClasses({ variant: "outline" })}
              >
                View Public Page
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/organizer/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to My Events</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/events/${event.id}`}
            className={buttonClasses({ variant: "outline", size: "sm" })}
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Public Page</span>
          </Link>
          <Link
            href="/organizer/check-in"
            className={buttonClasses({ variant: "outline", size: "sm" })}
          >
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Door Check-In</span>
          </Link>
        </div>
      </div>

      {/* Event Title Header */}
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          {event.title}
        </h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDate(event.date)}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {event.location.name}, {event.location.city}
          </span>
        </div>
      </div>

      {/* Live Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="riso-card p-4">
          <p className="text-xs text-muted-foreground">Tickets Sold</p>
          <p className="font-mono text-2xl font-bold tabular-nums mt-1">
            {metrics.sold}
            <span className="text-sm font-normal text-muted-foreground">
              {" "}
              / {metrics.capacity}
            </span>
          </p>
        </div>
        <div className="riso-card p-4">
          <p className="text-xs text-muted-foreground">Available</p>
          <p className="font-mono text-2xl font-bold tabular-nums mt-1 text-secondary">
            {metrics.available}
          </p>
        </div>
        <div className="riso-card p-4">
          <p className="text-xs text-muted-foreground">Active Holds</p>
          <p className="font-mono text-2xl font-bold tabular-nums mt-1">
            {metrics.reserved}
          </p>
        </div>
        <div className="riso-card p-4">
          <p className="text-xs text-muted-foreground">Gross Sales</p>
          <p className="font-mono text-2xl font-bold tabular-nums mt-1 text-primary">
            {formatCurrency(metrics.revenue)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-border flex items-center gap-1">
        <button
          type="button"
          onClick={() => setActiveTab("tickets")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
            activeTab === "tickets"
              ? "border-primary text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Ticket Tiers ({ticketTypes.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("details")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
            activeTab === "details"
              ? "border-primary text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Details &amp; Cover
        </button>
      </div>

      {activeTab === "tickets" ? (
        <TicketTypesManager
          eventId={eventId}
          eventDate={event.date}
          ticketTypes={ticketTypes}
          onChanged={loadData}
        />
      ) : (
        <div className="space-y-6">
          <CoverUploadCard
            eventId={eventId}
            eventTitle={event.title}
            thumbnailUrl={event.thumbnailUrl}
            onUploaded={loadData}
          />

          <EventEditorForm
            initialValue={{
              title: event.title,
              description: event.description,
              date: event.date,
              categories: event.categories,
              location: event.location,
            }}
            submitLabel="Save Event Changes"
            onSubmit={handleUpdateEvent}
          />

          <div className="riso-card p-6 border-destructive/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-destructive">Delete Event</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Removes this event from public listings and stops new ticket sales.
              </p>
            </div>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setShowDeleteModal(true)}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete Event</span>
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showDeleteModal}
        title={`Delete "${event.title}"?`}
        description="This event will be hidden from the catalog and attendees will no longer be able to purchase tickets."
        confirmLabel="Delete Event"
        destructive
        isLoading={deleting}
        onConfirm={handleDeleteEvent}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}
