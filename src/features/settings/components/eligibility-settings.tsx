"use client";

import { useState } from "react";

import { Label } from "@/components/ui/label";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import type {
  EligibilitySettingsRecord,
} from "../types/eligibility-settings.types";

import {
  EligibilitySettingsForm,
} from "./eligibility-settings-form";

import {
  MandatoryVerificationRequirements,
} from "./mandatory-verification-requirements";

interface EligibilitySettingsProps {
  record: EligibilitySettingsRecord;
}

export function EligibilitySettings({
  record,
}: EligibilitySettingsProps) {
  const [settings, setSettings] = useState(record);

  const [editionId, setEditionId] = useState(
    () =>
      record.editions.find(
        (edition) => edition.isCurrent
      )?.editionId ??
      record.editions[0]?.editionId ??
      ""
  );

  const selectedEdition = settings.editions.find(
    (edition) => edition.editionId === editionId
  );

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">
          Eligibility and verification
        </h2>

        <p className="text-sm text-muted-foreground">
          Manage championship eligibility policies and
          review mandatory verification requirements.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Championship edition</CardTitle>

          <CardDescription>
            Eligibility policies are managed separately
            for each championship edition.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="eligibility-edition">
              Select edition
            </Label>

            <select
              id="eligibility-edition"
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              value={editionId}
              onChange={(event) =>
                setEditionId(event.target.value)
              }
            >
              {settings.editions.length === 0 && (
                <option value="">
                  No championship editions
                </option>
              )}

              {settings.editions.map((edition) => (
                <option
                  key={edition.editionId}
                  value={edition.editionId}
                >
                  {edition.name}
                  {edition.isCurrent
                    ? " (Current edition)"
                    : ""}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {selectedEdition && (
        <EligibilitySettingsForm
          key={`${selectedEdition.editionId}:${selectedEdition.version}`}
          edition={selectedEdition}
          canManage={settings.canManage}
          onRecordChange={setSettings}
        />
      )}

      <MandatoryVerificationRequirements />
    </section>
  );
}