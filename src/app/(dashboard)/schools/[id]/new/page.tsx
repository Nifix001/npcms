
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { Button } from "@/components/ui/button";

import {
  SchoolForm,
} from "@/features/schools/components/school-form";

import {
  useSchool,
} from "@/features/schools/hooks/use-schools";

export default function EditSchoolPage() {
  const { id } = useParams<{ id: string }>();

  const school = useSchool(id);

  if (!school) {
    return (
      <div className="space-y-4 rounded-xl border bg-card p-10 text-center">
        <h2 className="text-xl font-semibold">
          School unavailable
        </h2>

        <p className="text-sm text-muted-foreground">
          This school does not exist or is outside
          your assigned jurisdiction.
        </p>

        <Button >
          <Link href="/schools" className="flex items-center">
            Back to Schools
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <SchoolForm
      key={school.id}
      school={school}
    />
  );
}
