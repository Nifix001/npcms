
import "server-only";

export function normalizeDuplicateIdentifier(
  value: string
): string {
  return value
    .normalize("NFC")
    .trim()
    .toUpperCase();
}

export function normalizeDuplicateName(
  value: string
): string {
  return value
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
}

export function createAdmissionDuplicateKey(
  schoolId: string,

  admissionNumber: string
): string {
  return JSON.stringify([
    schoolId,

    normalizeDuplicateIdentifier(
      admissionNumber
    ),
  ]);
}

export function createIdentityDuplicateKey(
  schoolId: string,

  surname: string,

  firstName: string,

  dateOfBirth: string
): string {
  return JSON.stringify([
    schoolId,

    normalizeDuplicateName(surname),

    normalizeDuplicateName(firstName),

    dateOfBirth,
  ]);
}

export function normalizeDuplicateNin(
  value: string | null | undefined
): string | null {
  const normalized =
    value?.trim() ?? "";

  if (!/^\d{11}$/.test(normalized)) {
    return null;
  }

  return normalized;
}

export function groupDuplicateValues<T>(
  values: T[],

  getKey: (value: T) => string | null
): T[][] {
  const groups =
    new Map<string, T[]>();

  for (const value of values) {
    const key = getKey(value);

    if (!key) {
      continue;
    }

    const existing =
      groups.get(key) ?? [];

    existing.push(value);

    groups.set(key, existing);
  }

  return Array.from(
    groups.values()
  ).filter(
    (group) => group.length > 1
  );
}
