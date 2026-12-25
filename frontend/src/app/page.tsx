import { getEvents } from "@/lib/api/events";
import { getCategories } from "@/lib/api/categories";
import EventCatalog from "@/components/events/EventCatalog";
import { CategoryDto, Event } from "@/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let events: Event[] = [];
  let categories: CategoryDto[] = [];

  try {
    [events, categories] = await Promise.all([
      getEvents({ sort: "date_asc" }),
      getCategories().catch(() => []),
    ]);
  } catch (error) {
    console.error("Failed to fetch events:", error);
  }

  return <EventCatalog initialEvents={events} categories={categories} />;
}
