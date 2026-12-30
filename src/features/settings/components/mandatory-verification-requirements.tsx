import {
  CheckCircle2,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  VERIFICATION_REQUIREMENTS,
} from "../constants/eligibility-settings.constants";

export function MandatoryVerificationRequirements() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="size-5" />
          Mandatory verification requirements
        </CardTitle>

        <CardDescription>
          These security requirements cannot be disabled
          through platform settings.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {VERIFICATION_REQUIREMENTS.map((requirement) => (
          <div
            key={requirement.title}
            className="flex items-start gap-3 rounded-lg border p-3"
          >
            <CheckCircle2
              className="mt-0.5 size-5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                {requirement.title}
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                {requirement.description}
              </p>
            </div>

            <LockKeyhole
              className="size-4 shrink-0 text-muted-foreground"
              aria-label="Mandatory requirement"
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}