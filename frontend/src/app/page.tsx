import { getEvents } from "@/lib/api/events";
import EventCard from "@/components/events/EventCard";
import { Event } from "@/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let events: Event[] = [];
  try {
    events = await getEvents();
  } catch (error) {
    console.error("Failed to fetch events:", error);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold mb-6">Upcoming Events</h1>
      {events.length === 0 ? (
        <p className="text-muted-foreground">No events available at the moment.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}