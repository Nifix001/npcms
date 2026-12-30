import type {
  EditionEligibilitySettings,
  EligibilityFormValues,
  UpdateEligibilitySettingsInput,
} from "../types/eligibility-settings.types";

import {
  updateEligibilitySettingsSchema,
} from "../schemas/eligibility-settings.schema";

export function toEligibilityFormValues(
  edition: EditionEligibilitySettings
): EligibilityFormValues {
  return {
    enabled: edition.minimumAge !== null,

    minimumAge:
      edition.minimumAge?.toString() ?? "",

    maximumAge:
      edition.maximumAge?.toString() ?? "",

    referenceDate:
      edition.referenceDate ?? "",
  };
}

function parseAge(value: string): number {
  if (!/^\d{1,3}$/.test(value.trim())) {
    return Number.NaN;
  }

  return Number(value);
}

export function prepareEligibilityUpdate(
  edition: EditionEligibilitySettings,
  values: EligibilityFormValues,
  requestId: string
): UpdateEligibilitySettingsInput {
  return updateEligibilitySettingsSchema.parse({
    requestId,

    editionId: edition.editionId,

    expectedVersion: edition.version,

    minimumAge: values.enabled
      ? parseAge(values.minimumAge)
      : null,

    maximumAge: values.enabled
      ? parseAge(values.maximumAge)
      : null,

    referenceDate: values.enabled
      ? values.referenceDate
      : null,
  });
}

export function hasEligibilityChanges(
  edition: EditionEligibilitySettings,
  input: UpdateEligibilitySettingsInput
): boolean {
  return (
    edition.minimumAge !== input.minimumAge ||
    edition.maximumAge !== input.maximumAge ||
    edition.referenceDate !== input.referenceDate
  );
}

export function isHistoricalEdition(
  edition: EditionEligibilitySettings
): boolean {
  return (
    edition.status === "COMPLETED" ||
    edition.status === "ARCHIVED"
  );
}

export function formatEligibilityRange(
  edition: EditionEligibilitySettings
): string {
  if (
    edition.minimumAge === null ||
    edition.maximumAge === null
  ) {
    return "No age restriction configured";
  }

  return `${edition.minimumAge}–${edition.maximumAge} years`;
}