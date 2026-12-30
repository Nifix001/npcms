import type {
  ChampionshipEdition,
  ChampionshipStatus,
  RegistrationAvailability,
} from "../types/championship-settings.types";

export const CHAMPIONSHIP_STATUS_LABELS: Record<
  ChampionshipStatus,
  string
> = {
  DRAFT: "Draft",
  REGISTRATION_OPEN: "Registration open",
  REGISTRATION_CLOSED: "Registration closed",
  COMPLETED: "Completed",
  ARCHIVED: "Archived",
};

export const REGISTRATION_AVAILABILITY_LABELS: Record<
  RegistrationAvailability,
  string
> = {
  AVAILABLE: "Registration available",
  NO_CURRENT_EDITION: "No current championship edition",
  INACTIVE_EDITION: "This is not the current edition",
  STATUS_CLOSED: "Registration is closed",
  SUSPENDED: "Registration has been suspended",
  DATES_NOT_CONFIGURED: "Registration dates are not configured",
  NOT_STARTED: "Registration has not started",
  DEADLINE_PASSED: "Registration deadline has passed",
};

export const CHAMPIONSHIP_STATUS_TRANSITIONS: Record<
  ChampionshipStatus,
  ChampionshipStatus[]
> = {
  DRAFT: [
    "DRAFT",
    "REGISTRATION_OPEN",
    "ARCHIVED",
  ],
  REGISTRATION_OPEN: [
    "REGISTRATION_OPEN",
    "REGISTRATION_CLOSED",
  ],
  REGISTRATION_CLOSED: [
    "REGISTRATION_CLOSED",
    "REGISTRATION_OPEN",
    "COMPLETED",
  ],
  COMPLETED: [
    "COMPLETED",
    "ARCHIVED",
  ],
  ARCHIVED: ["ARCHIVED"],
};

export function getCurrentChampionshipEdition(
  editions: ChampionshipEdition[]
): ChampionshipEdition | null {
  return (
    editions.find((edition) => edition.isCurrent) ??
    null
  );
}

export function getRegistrationAvailability(
  edition: ChampionshipEdition | null,
  now: number
): RegistrationAvailability {
  if (!edition) {
    return "NO_CURRENT_EDITION";
  }

  if (!edition.isCurrent) {
    return "INACTIVE_EDITION";
  }

  if (edition.status !== "REGISTRATION_OPEN") {
    return "STATUS_CLOSED";
  }

  if (!edition.registrationEnabled) {
    return "SUSPENDED";
  }

  if (
    !edition.registrationOpensAt ||
    !edition.registrationClosesAt
  ) {
    return "DATES_NOT_CONFIGURED";
  }

  if (
    now < Date.parse(edition.registrationOpensAt)
  ) {
    return "NOT_STARTED";
  }

  if (
    now >= Date.parse(edition.registrationClosesAt)
  ) {
    return "DEADLINE_PASSED";
  }

  return "AVAILABLE";
}

export function formatChampionshipTimestamp(
  value: string | null
): string {
  if (!value) {
    return "Not configured";
  }

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  }).format(new Date(value));
}

/**
 * Convert an ISO timestamp into a datetime-local value
 * displayed in West Africa Time.
 */
export function toWatDateTimeInput(
  value: string | null
): string {
  if (!value) {
    return "";
  }

  const timestamp = Date.parse(value);

  if (!Number.isFinite(timestamp)) {
    return "";
  }

  const watTimestamp =
    timestamp + 60 * 60 * 1000;

  return new Date(watTimestamp)
    .toISOString()
    .slice(0, 19);
}

/**
 * Interpret datetime-local input as WAT, regardless of
 * the administrator's browser timezone.
 */
export function fromWatDateTimeInput(
  value: string
): string | null {
  if (!value) {
    return null;
  }

  const timestamp = Date.parse(
    `${value}+01:00`
  );

  if (!Number.isFinite(timestamp)) {
    throw new Error("Invalid registration date.");
  }

  return new Date(timestamp).toISOString();
}