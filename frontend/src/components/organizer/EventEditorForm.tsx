"use client";

import React, { FormEvent, useEffect, useState } from "react";
import { ImagePlus, MapPin, ChevronDown, ChevronUp, X } from "lucide-react";
import { CategoryDto, EventRequest, LocationDto } from "@/types";
import { getCategories } from "@/lib/api/categories";
import { getLocations } from "@/lib/api/locations";
import { getErrorMessage } from "@/lib/api/client";
import {
  apiDateTimeToInputDateTime,
  inputDateTimeToApiLocalDateTime,
} from "@/lib/formatters";
import { Input, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  tbilisi: { lat: 41.7151, lng: 44.8271 },
  batumi: { lat: 41.6168, lng: 41.6367 },
  kutaisi: { lat: 42.2679, lng: 42.6946 },
  rustavi: { lat: 41.5495, lng: 44.9932 },
  telavi: { lat: 41.9198, lng: 45.4731 },
};

const MAX_COVER_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

type EventEditorFormProps = {
  initialValue?: Partial<EventRequest>;
  submitLabel: string;
  allowCoverUpload?: boolean;
  onSubmit: (payload: EventRequest, coverFile?: File | null) => Promise<void>;
};

export default function EventEditorForm({
  initialValue,
  submitLabel,
  allowCoverUpload = false,
  onSubmit,
}: EventEditorFormProps) {
  const [availableCategories, setAvailableCategories] = useState<CategoryDto[]>([]);
  const [availableLocations, setAvailableLocations] = useState<LocationDto[]>([]);

  const [title, setTitle] = useState(initialValue?.title ?? "");
  const [description, setDescription] = useState(initialValue?.description ?? "");
  const [date, setDate] = useState(apiDateTimeToInputDateTime(initialValue?.date));
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    (initialValue?.categories ?? []).map((c) => c.name)
  );

  const [venueMode, setVenueMode] = useState<"existing" | "new">(
    initialValue?.location?.name ? "new" : "existing"
  );
  const [selectedVenueName, setSelectedVenueName] = useState(
    initialValue?.location?.name ?? ""
  );
  const [locationName, setLocationName] = useState(initialValue?.location?.name ?? "");
  const [address, setAddress] = useState(initialValue?.location?.address ?? "");
  const [city, setCity] = useState(initialValue?.location?.city ?? "Tbilisi");
  const [latitude, setLatitude] = useState(
    initialValue?.location?.latitude !== undefined
      ? String(initialValue.location.latitude)
      : "41.7151"
  );
  const [longitude, setLongitude] = useState(
    initialValue?.location?.longitude !== undefined
      ? String(initialValue.location.longitude)
      : "44.8271"
  );
  const [showCoords, setShowCoords] = useState(false);

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      getCategories().catch(() => []),
      getLocations().catch(() => []),
    ]).then(([cats, locs]) => {
      setAvailableCategories(cats);
      setAvailableLocations(locs);
      if (!initialValue?.location?.name && locs.length > 0) {
        const first = locs[0];
        setVenueMode("existing");
        setSelectedVenueName(first.name);
        setLocationName(first.name);
        setAddress(first.address);
        setCity(first.city);
        setLatitude(String(first.latitude));
        setLongitude(String(first.longitude));
      } else if (locs.length === 0) {
        setVenueMode("new");
      }
    });
  }, [initialValue?.location?.name]);

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  const toggleCategory = (name: string) => {
    setSelectedCategories((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]
    );
  };

  const handleSelectExistingVenue = (venueName: string) => {
    setSelectedVenueName(venueName);
    const match = availableLocations.find((l) => l.name === venueName);
    if (match) {
      setLocationName(match.name);
      setAddress(match.address);
      setCity(match.city);
      setLatitude(String(match.latitude));
      setLongitude(String(match.longitude));
    }
  };

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    const preset = CITY_COORDS[nextCity.trim().toLowerCase()];
    if (preset && !showCoords) {
      setLatitude(String(preset.lat));
      setLongitude(String(preset.lng));
    }
  };

  const handleCoverPick = (file: File | null) => {
    if (!file) {
      setCoverFile(null);
      setCoverPreview(null);
      return;
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Cover image must be a JPEG, PNG, or WebP file.");
      return;
    }
    if (file.size > MAX_COVER_BYTES) {
      setError("Cover image must be smaller than 5MB.");
      return;
    }
    setError("");
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!title.trim() || !description.trim()) {
      setError("Event title and description are required.");
      return;
    }
    if (!date) {
      setError("Please select the event date and start time.");
      return;
    }
    if (!locationName.trim() || !address.trim() || !city.trim()) {
      setError("Venue name, address, and city are required.");
      return;
    }

    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      setError("Latitude and longitude must be valid numbers.");
      return;
    }

    const payload: EventRequest = {
      title: title.trim(),
      description: description.trim(),
      date: inputDateTimeToApiLocalDateTime(date),
      categories: selectedCategories.map((name) => ({ name })),
      location: {
        name: locationName.trim(),
        address: address.trim(),
        city: city.trim(),
        latitude: latNum,
        longitude: lngNum,
      },
    };

    try {
      setSaving(true);
      await onSubmit(payload, coverFile);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save event."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-[var(--radius)] border border-destructive/30 bg-destructive/5 text-xs font-medium text-destructive"
        >
          {error}
        </div>
      )}

      {/* Core Event Details */}
      <div className="riso-card p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold">Event Information</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Give attendees clear details about what to expect.
          </p>
        </div>

        <Input
          label="Event Title"
          name="title"
          placeholder="e.g. Tbilisi Electronic Night: Winter Showcase"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <Textarea
          label="Description"
          name="description"
          rows={5}
          placeholder="Describe the lineup, doors open time, dress code, or special notes..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />

        <Input
          label="Event Date & Start Time"
          name="date"
          type="datetime-local"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />

        {/* Category Multi-Select */}
        <div className="space-y-2 pt-1">
          <span className="block font-mono text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
            Categories
          </span>
          {availableCategories.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Loading categories...
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {availableCategories.map((cat) => {
                const selected = selectedCategories.includes(cat.name);
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => toggleCategory(cat.name)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer border ${
                      selected
                        ? "bg-card-dark text-card border-card-dark"
                        : "bg-popover text-foreground/85 border-border hover:border-foreground/40"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Venue Selection */}
      <div className="riso-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">Venue &amp; Location</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Pick an existing venue or register a new location.
            </p>
          </div>
          {availableLocations.length > 0 && (
            <div className="inline-flex rounded-[var(--radius)] border border-border bg-popover p-0.5 self-start">
              <button
                type="button"
                onClick={() => {
                  setVenueMode("existing");
                  if (selectedVenueName) {
                    handleSelectExistingVenue(selectedVenueName);
                  } else if (availableLocations[0]) {
                    handleSelectExistingVenue(availableLocations[0].name);
                  }
                }}
                className={`px-3 py-1 rounded-[var(--radius-sm)] text-xs font-medium cursor-pointer transition-colors ${
                  venueMode === "existing"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Existing Venue
              </button>
              <button
                type="button"
                onClick={() => {
                  setVenueMode("new");
                  setLocationName("");
                  setAddress("");
                  setCity("Tbilisi");
                  setLatitude("41.7151");
                  setLongitude("44.8271");
                }}
                className={`px-3 py-1 rounded-[var(--radius-sm)] text-xs font-medium cursor-pointer transition-colors ${
                  venueMode === "new"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                New Venue
              </button>
            </div>
          )}
        </div>

        {venueMode === "existing" && availableLocations.length > 0 ? (
          <div className="space-y-3">
            <label
              htmlFor="existing-venue-select"
              className="block font-mono text-[11px] uppercase tracking-wider text-muted-foreground font-medium"
            >
              Choose Venue
            </label>
            <select
              id="existing-venue-select"
              value={selectedVenueName}
              onChange={(e) => handleSelectExistingVenue(e.target.value)}
              className="riso-slot w-full h-10 px-3 text-sm"
            >
              {availableLocations.map((loc) => (
                <option key={loc.name} value={loc.name}>
                  {loc.name} — {loc.city}
                </option>
              ))}
            </select>
            {locationName && (
              <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
                <span>
                  {address}, {city}
                </span>
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <Input
              label="Venue Name"
              name="locationName"
              placeholder="e.g. Fabrika Courtyard"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Street Address"
                name="address"
                placeholder="8 Egnate Ninoshvili St"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
              <Input
                label="City"
                name="city"
                placeholder="Tbilisi"
                value={city}
                onChange={(e) => handleCityChange(e.target.value)}
                required
              />
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowCoords((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {showCoords ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Custom GPS coordinates (optional — auto-filled by city)</span>
              </button>
              {showCoords && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                  <Input
                    label="Latitude"
                    type="number"
                    step="any"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                  />
                  <Input
                    label="Longitude"
                    type="number"
                    step="any"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Optional Initial Cover Upload */}
      {allowCoverUpload && (
        <div className="riso-card p-6 space-y-3">
          <div>
            <h2 className="text-base font-bold">Cover Image (Optional)</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Recommended 16:9 ratio · JPEG, PNG, or WebP up to 5MB.
            </p>
          </div>

          {coverPreview ? (
            <div className="relative aspect-[16/9] w-full rounded-[var(--radius)] overflow-hidden border border-border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverPreview}
                alt="Selected cover preview"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => handleCoverPick(null)}
                aria-label="Remove selected cover"
                className="absolute top-3 right-3 h-8 w-8 rounded-full bg-card-dark/85 text-card flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center gap-2 py-8 px-4 rounded-[var(--radius)] border border-dashed border-border bg-popover hover:border-foreground/45 cursor-pointer transition-colors text-center">
              <ImagePlus className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm font-medium text-foreground">
                Click to select a cover image
              </span>
              <span className="text-xs text-muted-foreground">
                JPEG, PNG, or WebP · Max 5MB
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleCoverPick(e.target.files?.[0] ?? null)}
              />
            </label>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={saving}
          loadingText="Saving event..."
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
