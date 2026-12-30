"use client";

import { useRef, useState } from "react";

import {
  AlertTriangle,
  Loader2,
  Save,
  RefreshCw,
} from "lucide-react";

import { toast } from "sonner";
import { ZodError } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  getEditionEligibilitySettingsAction,
  updateEditionEligibilitySettingsAction,
} from "../actions/eligibility-settings.actions";

import {
  formatEligibilityRange,
  hasEligibilityChanges,
  isHistoricalEdition,
  prepareEligibilityUpdate,
  toEligibilityFormValues,
} from "../utils/eligibility-settings.utils";

import type {
  EditionEligibilitySettings,
  EligibilitySettingsRecord,
  UpdateEligibilitySettingsInput,
} from "../types/eligibility-settings.types";

interface EligibilitySettingsFormProps {
  edition: EditionEligibilitySettings;
  canManage: boolean;

  onRecordChange: (
    record: EligibilitySettingsRecord
  ) => void;
}

export function EligibilitySettingsForm({
  edition,
  canManage,
  onRecordChange,
}: EligibilitySettingsFormProps) {
  const [values, setValues] = useState(
    () => toEligibilityFormValues(edition)
  );

  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [conflict, setConflict] = useState(false);

  const [error, setError] = useState<string | null>(
    null
  );

  const pendingRequest =
    useRef<UpdateEligibilitySettingsInput | null>(
      null
    );

  const busy = useRef(false);

  const editable =
    canManage && !isHistoricalEdition(edition);

  const disabled =
    !editable || saving || refreshing || conflict;

  function updateField<
    K extends keyof typeof values
  >(
    field: K,
    value: (typeof values)[K]
  ) {
    pendingRequest.current = null;

    setError(null);

    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function reloadSettings() {
    if (busy.current) {
      return;
    }

    busy.current = true;

    setRefreshing(true);
    setError(null);

    try {
      const result =
        await getEditionEligibilitySettingsAction();

      if (!result.success) {
        setError(result.error);
        return;
      }

      const updated = result.data.editions.find(
        (item) => item.editionId === edition.editionId
      );

      if (updated) {
        setValues(toEligibilityFormValues(updated));
      }

      pendingRequest.current = null;

      setConflict(false);

      onRecordChange(result.data);

      toast.success("Eligibility settings reloaded.");
    } catch {
      setError("Unable to reload eligibility settings.");
    } finally {
      busy.current = false;
      setRefreshing(false);
    }
  }

  async function saveSettings() {
    if (busy.current || disabled) {
      return;
    }

    setError(null);

    let input: UpdateEligibilitySettingsInput;

    try {
      input = prepareEligibilityUpdate(
        edition,
        values,
        pendingRequest.current?.requestId ??
          crypto.randomUUID()
      );
    } catch (validationError) {
      setError(
        validationError instanceof ZodError
          ? validationError.issues[0]?.message ??
              "Invalid eligibility settings."
          : "Invalid eligibility settings."
      );

      return;
    }

    if (!hasEligibilityChanges(edition, input)) {
      toast.info("No eligibility settings have changed.");
      return;
    }

    const confirmed = window.confirm(
      "Update championship eligibility rules? " +
        "These changes affect future registrations, " +
        "relevant participant edits and verification decisions. " +
        "Existing verified participants will not be automatically modified."
    );

    if (!confirmed) {
      return;
    }

    pendingRequest.current = input;

    busy.current = true;

    setSaving(true);

    try {
      const result =
        await updateEditionEligibilitySettingsAction(
          input
        );

      if (!result.success) {
        setError(result.error);

        if (result.code === "CONFLICT") {
          setConflict(true);
          pendingRequest.current = null;
        }

        return;
      }

      const updated = result.data.editions.find(
        (item) => item.editionId === edition.editionId
      );

      if (updated) {
        setValues(toEligibilityFormValues(updated));
      }

      pendingRequest.current = null;

      onRecordChange(result.data);

      toast.success(
        "Eligibility settings updated successfully."
      );
    } catch {
      setError(
        "Unable to confirm the update. " +
          "Retry or reload the settings."
      );
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Participant age eligibility</CardTitle>

        <CardDescription>
          {edition.name} · Configuration version{" "}
          {edition.version}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="rounded-lg border bg-muted/40 p-4">
          <p className="text-sm text-muted-foreground">
            Current eligibility policy
          </p>

          <p className="mt-1 font-medium">
            {formatEligibilityRange(edition)}
          </p>
        </div>

        {!editable && (
          <p className="text-sm text-muted-foreground">
            {isHistoricalEdition(edition)
              ? "Historical championship settings are read-only."
              : "Only super administrators can modify eligibility settings."}
          </p>
        )}

        <div className="flex items-center gap-3">
          <input
            id="eligibility-enabled"
            type="checkbox"
            className="size-4 accent-primary"
            checked={values.enabled}
            disabled={disabled}
            onChange={(event) =>
              updateField(
                "enabled",
                event.target.checked
              )
            }
          />

          <Label htmlFor="eligibility-enabled">
            Enforce participant age restrictions
          </Label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="eligibility-minimum-age">
              Minimum age
            </Label>

            <Input
              id="eligibility-minimum-age"
              type="number"
              min={0}
              max={100}
              step={1}
              placeholder="Not configured"
              value={values.minimumAge}
              disabled={disabled || !values.enabled}
              onChange={(event) =>
                updateField(
                  "minimumAge",
                  event.target.value
                )
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="eligibility-maximum-age">
              Maximum age
            </Label>

            <Input
              id="eligibility-maximum-age"
              type="number"
              min={0}
              max={100}
              step={1}
              placeholder="Not configured"
              value={values.maximumAge}
              disabled={disabled || !values.enabled}
              onChange={(event) =>
                updateField(
                  "maximumAge",
                  event.target.value
                )
              }
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="eligibility-reference-date">
            Age reference date
          </Label>

          <Input
            id="eligibility-reference-date"
            type="date"
            value={values.referenceDate}
            disabled={disabled || !values.enabled}
            onChange={(event) =>
              updateField(
                "referenceDate",
                event.target.value
              )
            }
          />

          <p className="text-xs text-muted-foreground">
            Participant age is calculated in completed
            years on this date, not on the registration date.
          </p>
        </div>

        <div className="flex items-start gap-3 rounded-lg border p-3">
          <AlertTriangle
            className="mt-0.5 size-5 shrink-0 text-amber-600"
          />

          <p className="text-sm text-muted-foreground">
            Only configure age limits approved by the
            championship organizers. Existing verified
            participants are not automatically invalidated.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="text-sm text-destructive"
          >
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={saving || refreshing}
            onClick={reloadSettings}
          >
            <RefreshCw
              className={
                refreshing
                  ? "size-4 animate-spin"
                  : "size-4"
              }
            />

            Reload
          </Button>

          {editable && (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={disabled}
                onClick={() => {
                  pendingRequest.current = null;
                  setError(null);

                  setValues(
                    toEligibilityFormValues(edition)
                  );
                }}
              >
                Reset
              </Button>

              <Button
                type="button"
                disabled={disabled}
                onClick={saveSettings}
              >
                {saving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}

                {saving
                  ? "Saving..."
                  : "Save eligibility settings"}
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}