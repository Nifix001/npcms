"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import {
  ParticipantForm,
} from "@/features/participants/components/participant-form";

import {
  useSchools,
} from "@/features/schools/hooks/use-schools";

function RegistrationContent() {
  const searchParams = useSearchParams();
  const schools = useSchools();

  const schoolId = searchParams.get("schoolId");

  const initialSchool = schools.find(
    (school) => school.id === schoolId
  );

  return (
    <ParticipantForm
      key={initialSchool?.id ?? "new-participant"}
      initialSchool={initialSchool}
    />
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-muted-foreground">
          Loading registration form...
        </div>
      }
    >
      <RegistrationContent />
    </Suspense>
  );
}
