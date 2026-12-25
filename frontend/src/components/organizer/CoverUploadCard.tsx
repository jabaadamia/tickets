"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Upload } from "lucide-react";
import { toast } from "sonner";
import { uploadEventThumbnail } from "@/lib/api/events";
import { getErrorMessage, resolveMediaUrl } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";

const MAX_COVER_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface CoverUploadCardProps {
  eventId: string;
  eventTitle: string;
  thumbnailUrl?: string | null;
  onUploaded: () => Promise<void>;
}

export function CoverUploadCard({
  eventId,
  eventTitle,
  thumbnailUrl,
  onUploaded,
}: CoverUploadCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const imageUrl = resolveMediaUrl(thumbnailUrl);

  const processFile = async (file: File) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Only JPEG, PNG, and WebP images are supported.");
      return;
    }
    if (file.size > MAX_COVER_BYTES) {
      toast.error("Image size must not exceed 5MB.");
      return;
    }
    setUploading(true);
    try {
      await uploadEventThumbnail(eventId, file);
      await onUploaded();
      toast.success("Cover image updated");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to upload cover image."));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="riso-card p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold">Event Cover Banner</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Displayed on the events directory and event page · 16:9 recommended.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          isLoading={uploading}
          loadingText="Uploading..."
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{imageUrl ? "Replace Cover" : "Upload Cover"}</span>
        </Button>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) void processFile(file);
        }}
        className={`relative aspect-[16/9] w-full rounded-[var(--radius)] overflow-hidden border transition-colors ${
          isDragging
            ? "border-primary bg-primary/5"
            : "border-dashed border-border bg-popover"
        }`}
      >
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={eventTitle}
            fill
            sizes="(max-width: 1024px) 100vw, 768px"
            unoptimized
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-center p-4">
            <ImagePlus className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">
              Drag and drop an image here, or click Upload Cover
            </p>
            <p className="text-xs text-muted-foreground">
              JPEG, PNG, or WebP · up to 5MB
            </p>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void processFile(file);
        }}
      />
    </div>
  );
}
