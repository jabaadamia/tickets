"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  X,
  Calendar,
  MapPin,
  ArrowRight,
  SlidersHorizontal,
  Ticket,
} from "lucide-react";
import { CategoryDto, Event } from "@/types";
import { EventQueryParams, getEvents } from "@/lib/api/events";
import { resolveMediaUrl } from "@/lib/api/client";
import { formatCurrency, formatDate } from "@/lib/formatters";
import EventCard from "./EventCard";
import { Button, buttonClasses } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";

interface EventCatalogProps {
  initialEvents: Event[];
  categories: CategoryDto[];
}

export default function EventCatalog({
  initialEvents,
  categories,
}: EventCatalogProps) {
  const [events, setEvents] = useState<Event[]>(initialEvents);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedCity, setSelectedCity] = useState<string>("");
  const [sort, setSort] = useState<EventQueryParams["sort"]>("date_asc");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isFirstRender = useRef(true);

  const cities = useMemo(() => {
    const unique = new Set<string>();
    initialEvents.forEach((e) => {
      if (e.location?.city) unique.add(e.location.city.trim());
    });
    return Array.from(unique).sort();
  }, [initialEvents]);

  const activeCategoryNames = useMemo(() => {
    const names = new Set<string>();
    initialEvents.forEach((e) => {
      e.categories?.forEach((c) => names.add(c.name));
    });
    categories.forEach((c) => {
      if (names.size === 0 || names.has(c.name)) {
        names.add(c.name);
      }
    });
    return Array.from(names).sort();
  }, [initialEvents, categories]);

  const featuredEvent = useMemo(() => {
    if (initialEvents.length === 0) return null;
    const sorted = [...initialEvents].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    return sorted.find((e) => e.thumbnailUrl) ?? sorted[0];
  }, [initialEvents]);

  const hasActiveFilters = Boolean(
    query.trim() || selectedCategory || selectedCity || sort !== "date_asc"
  );

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await getEvents({
          q: query.trim() || undefined,
          category: selectedCategory || undefined,
          city: selectedCity || undefined,
          sort,
        });
        if (!cancelled) {
          setEvents(data);
        }
      } catch {
        if (!cancelled) {
          setError("Could not refresh events. Showing last loaded results.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, selectedCategory, selectedCity, sort]);

  const resetFilters = () => {
    setQuery("");
    setSelectedCategory("");
    setSelectedCity("");
    setSort("date_asc");
  };

  const featuredImageUrl = featuredEvent
    ? resolveMediaUrl(featuredEvent.thumbnailUrl)
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Featured Editorial Hero */}
      {featuredEvent && (
        <section
          aria-label="Featured event"
          className="riso-card-dark overflow-hidden rounded-[var(--radius-lg)]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-card/10 border border-card/15 text-xs font-medium text-card">
                  <span
                    className="h-2 w-2 rounded-full bg-accent"
                    aria-hidden="true"
                  />
                  <span>Featured Upcoming Event</span>
                </div>

                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-card leading-[1.12]">
                  {featuredEvent.title}
                </h1>

                <p className="text-sm sm:text-base text-card/75 line-clamp-3 leading-relaxed">
                  {featuredEvent.description}
                </p>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-sm text-card/85">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
                    <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
                    {formatDate(featuredEvent.date)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs">
                    <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                    {featuredEvent.location.name}, {featuredEvent.location.city}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={`/events/${featuredEvent.id}`}
                  className={buttonClasses({ variant: "primary", size: "lg" })}
                >
                  <span>
                    {featuredEvent.minPrice
                      ? `Get Tickets · From ${formatCurrency(featuredEvent.minPrice)}`
                      : "Get Tickets"}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#events-catalog"
                  className="inline-flex items-center justify-center h-11 px-5 rounded-[var(--radius)] border border-card/25 text-card text-sm font-medium hover:bg-card/10 transition-colors"
                >
                  Browse all events
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 relative min-h-[240px] sm:min-h-[320px] lg:min-h-full bg-card-dark">
              {featuredImageUrl ? (
                <Image
                  src={featuredImageUrl}
                  alt={featuredEvent.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  unoptimized
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Ticket className="h-14 w-14 text-card/30" aria-hidden="true" />
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Search, Filter & Sort Toolbar */}
      <section id="events-catalog" aria-label="Discover events" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Upcoming Events
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Concerts, festivals, theater, talks, and nightlife — direct QR tickets.
            </p>
          </div>
          <p className="font-mono text-xs text-muted-foreground tabular-nums">
            {isLoading
              ? "Updating..."
              : `${events.length} ${events.length === 1 ? "event" : "events"}`}
          </p>
        </div>

        <div className="riso-card p-3 sm:p-4 space-y-3.5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search input */}
            <div className="md:col-span-6 relative">
              <Search
                className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search events, artists, or venues..."
                aria-label="Search events"
                className="riso-slot w-full h-10 pl-10 pr-9 text-sm placeholder:text-muted-foreground/75"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* City filter */}
            <div className="md:col-span-3">
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                aria-label="Filter by city"
                className="riso-slot w-full h-10 px-3 text-sm"
              >
                <option value="">All cities</option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort selector */}
            <div className="md:col-span-3 relative">
              <SlidersHorizontal
                className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                value={sort}
                onChange={(e) =>
                  setSort(e.target.value as EventQueryParams["sort"])
                }
                aria-label="Sort events"
                className="riso-slot w-full h-10 pl-9 pr-3 text-sm"
              >
                <option value="date_asc">Date: Soonest</option>
                <option value="date_desc">Date: Latest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Recently Added</option>
              </select>
            </div>
          </div>

          {/* Category filter pills */}
          {activeCategoryNames.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedCategory("")}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  selectedCategory === ""
                    ? "bg-card-dark text-card"
                    : "bg-muted text-foreground/80 hover:bg-muted/70 hover:text-foreground"
                }`}
              >
                All
              </button>
              {activeCategoryNames.map((cat) => {
                const active = selectedCategory.toLowerCase() === cat.toLowerCase();
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(active ? "" : cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-card-dark text-card"
                        : "bg-muted text-foreground/80 hover:bg-muted/70 hover:text-foreground"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="ml-auto text-xs font-medium text-secondary hover:underline cursor-pointer px-2 py-1"
                >
                  Reset filters
                </button>
              )}
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="riso-card overflow-hidden">
                <Skeleton className="aspect-[16/9] w-full rounded-none border-0" />
                <div className="p-5 space-y-3">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-6 w-4/5" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="py-8">
            <EmptyState
              icon={<Ticket className="h-6 w-6 text-muted-foreground" aria-hidden="true" />}
              title={hasActiveFilters ? "No matching events" : "No upcoming events yet"}
              description={
                hasActiveFilters
                  ? "Try adjusting your search terms, city, or category filter to see more events."
                  : "Check back soon — organizers publish new concerts and live shows regularly."
              }
              action={
                hasActiveFilters ? (
                  <Button variant="outline" onClick={resetFilters}>
                    Clear all filters
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
