
"use client";

import {
  UserRound,
  Loader2,
  ImageOff,
} from "lucide-react";

import {
  useParticipantPhoto,
} from "../hooks/use-participant-photo";

interface ParticipantPhotoProps {
  reference: string;
  participantId: string;
  name: string;
  className?: string;
}

export function ParticipantPhoto({
  reference,
  participantId,
  name,
  className = "",
}: ParticipantPhotoProps) {
  const { url, loading, error } =
    useParticipantPhoto(
      reference,
      participantId
    );

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-lg border bg-muted ${className}`}
    >
      {loading ? (
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      ) : url ? (
        // Blob URLs do not need Next.js optimization.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={`Passport photograph of ${name}`}
          className="h-full w-full object-contain"
        />
      ) : error ? (
        <div className="flex flex-col items-center gap-2 p-2 text-center">
          <ImageOff className="size-8 text-muted-foreground" />

          <span className="text-xs text-muted-foreground">
            Photo unavailable
          </span>
        </div>
      ) : (
        <UserRound className="size-12 text-muted-foreground" />
      )}
    </div>
  );
}
