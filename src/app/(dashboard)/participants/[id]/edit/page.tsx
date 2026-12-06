"use client";

import { useParams } from "next/navigation";
import Link from "next/link";

import { Button } from "@/components/ui/button";

import {
  ParticipantForm,
} from "@/features/participants/components/participant-form";

import {
  useParticipant,
} from "@/features/participants/hooks/use-participants";

export default function EditParticipantPage() {
  const params = useParams<{ id: string }>();

  const participant = useParticipant(params.id);

  if (!participant) {
    return (
      <div className="space-y-4 rounded-xl border bg-card p-8 text-center">
        <h2 className="text-xl font-semibold">
          Participant unavailable
        </h2>

        <p className="text-sm text-muted-foreground">
          The requested participant could not be found.
        </p>

        <Button>
          <Link href="/participants" className="flex items-center">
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
