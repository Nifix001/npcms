export function formatIdCardParticipantName(
  surname: string,
  firstName: string,
  otherNames?: string | null
): string {
  return [surname, firstName, otherNames]
    .filter(
      (value): value is string =>
        typeof value === "string" &&
        value.trim().length > 0
    )
    .map((value) =>
      value.trim().replace(/\s+/g, " ")
    )
    .join(" ")
    .toUpperCase();
}

export function formatIdCardSports(
  sports: string[]
): string {
  return Array.from(
    new Set(
      sports
        .map((sport) => sport.trim())
        .filter(Boolean)
    )
  )
    .sort((a, b) => a.localeCompare(b))
    .join(" / ");
}

export function formatIdCardDate(
  value: string
): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid ID card date.");
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(date);
}

export function formatIdCardValidUntil(
  expiresAt: string
): string {
  const timestamp = Date.parse(expiresAt);

  if (!Number.isFinite(timestamp)) {
    throw new Error("Invalid ID card expiration.");
  }

  // Expiration is an exclusive boundary.
  // Midnight on January 1 means the last
  // valid calendar day is December 31.
  return formatIdCardDate(
    new Date(timestamp - 1).toISOString()
  );
}

export function formatIdCardVersion(
  version: number
): string {
  return String(version).padStart(2, "0");
}

export function getIdCardNameFontSize(
  name: string
): number {
  if (name.length > 65) return 9;
  if (name.length > 45) return 11;
  if (name.length > 30) return 13;

  return 15;
}

export function getIdCardSchoolFontSize(
  schoolName: string
): number {
  if (schoolName.length > 75) return 8;
  if (schoolName.length > 50) return 9;

  return 11;
}