"use client";

import { useParams } from "next/navigation";
import Link from "next/link";

import { Button } from "@/components/ui/button";

import { ParticipantForm } from "@/features/participants/components/participant-form";

import { useParticipantQuery } from "@/features/participants/hooks/use-participant-queries";

export default function EditParticipantPage() {
  const params = useParams<{ id: string }>();

  const {
    data: participant,
    isPending,
    isError,
  } = useParticipantQuery(params.id);

  if (isPending) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        Loading participant...
      </div>
    );
  }

  if (isError || !participant) {
    return (
      <div className="space-y-4 rounded-xl border bg-card p-8 text-center">
        <h2 className="text-xl font-semibold">
          Participant unavailable
        </h2>

        <p className="text-sm text-muted-foreground">
          The participant could not be found or accessed.
        </p>

        <Button>
          <Link href="/participants">
            Back to Participants
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <ParticipantForm
      key={participant.id}
      participant={participant}
    />
  );
}