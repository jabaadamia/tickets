import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEventById, getEventTicketTypes } from "@/lib/api/events";
import { Event, TicketTypeResponse } from "@/types";
import EventDetail from "@/components/events/EventDetail";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  try {
    const event = await getEventById(id);
    return {
      title: event.title,
      description: event.description.slice(0, 160),
    };
  } catch {
    return { title: "Event Not Found" };
  }
}

export default async function EventPage({ params }: PageProps) {
  let event: Event | null = null;
  let ticketTypes: TicketTypeResponse[] = [];
  const { id } = await params;

  try {
    [event, ticketTypes] = await Promise.all([
      getEventById(id),
      getEventTicketTypes(id),
    ]);
  } catch (err) {
    console.error("Failed to fetch event:", err);
  }

  if (!event) {
    notFound();
  }

  return <EventDetail event={event} ticketTypes={ticketTypes} />;
}
