"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import EventEditorForm from "@/components/organizer/EventEditorForm";
import { createEvent, uploadEventThumbnail } from "@/lib/api/events";
import { EventRequest } from "@/types";

export default function NewOrganizerEventPage() {
  const router = useRouter();

  const handleCreate = async (payload: EventRequest, coverFile?: File | null) => {
    const createdEvent = await createEvent(payload);
    if (coverFile) {
      try {
        await uploadEventThumbnail(String(createdEvent.id), coverFile);
      } catch {
        toast.warning("Event created, but cover image upload failed. You can retry below.");
      }
    }
    toast.success("Event created! Now add ticket tiers.");
    router.push(`/organizer/events/${createdEvent.id}`);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <Link
          href="/organizer/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to My Events</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-3">
          Create New Event
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Set up your event details and venue. You can add ticket tiers right after saving.
        </p>
      </div>

      <EventEditorForm
        submitLabel="Publish Event & Add Tickets"
        allowCoverUpload
        onSubmit={handleCreate}
      />
    </div>
  );
}
