export function sanitizeSpreadsheetValue(
  value: unknown
): string | number {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "number") {
    return Number.isFinite(value)
      ? value
      : "";
  }

  const text = String(value)
    .replace(/\u0000/g, "");

  const normalized = text.normalize("NFKC");

  const dangerousFormula =
    /^[\s\u0000-\u001f\u007f\u200b-\u200f\ufeff]*[=+\-@]/u;

  const dangerousControl =
    /^[\t\r\n]/;

  if (
    dangerousFormula.test(normalized) ||
    dangerousControl.test(normalized)
  ) {
    return `'${text}`;
  }

  return text;
}


export function formatExportStatus(
  value: string
): string {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(
      /\b\w/g,
      (character) =>
        character.toUpperCase()
    );
}


export function formatNigeriaDateTime(
  value: string
): string {
  return new Intl.DateTimeFormat(
    "en-GB",
    {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Africa/Lagos",
    }
  ).format(new Date(value));
}


export function createParticipantExportFileName(
  format: "XLSX" | "CSV"
): string {
  const timestamp =
    new Date()
      .toISOString()
      .replace(/[:.]/g, "-");

  return [
    "NPCMS",
    "Participants",
    timestamp,
  ].join("_") +
    `.${format.toLowerCase()}`;
}