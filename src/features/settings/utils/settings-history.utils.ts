import {
  SETTINGS_HISTORY_FIELD_LABELS,
  SETTINGS_HISTORY_ACTION_LABELS,
} from "../constants/settings-history.constants";

import type {
  SettingsHistoryDifference,
  SettingsHistoryRecord,
} from "../types/settings-history.types";

export function humanizeHistoryField(
  field: string
): string {
  const label =
    SETTINGS_HISTORY_FIELD_LABELS[field];

  if (label) {
    return label;
  }

  const normalized = field
    .replace(/_/g, " ")
    .replace(
      /([a-z0-9])([A-Z])/g,
      "$1 $2"
    )
    .trim();

  if (!normalized) {
    return "Unknown field";
  }

  return (
    normalized.charAt(0).toUpperCase() +
    normalized.slice(1)
  );
}

export function getHistoryActionLabel(
  action: string
): string {
  return (
    SETTINGS_HISTORY_ACTION_LABELS[action] ??
    humanizeHistoryField(
      action.toLowerCase()
    )
  );
}

export function formatHistoryTimestamp(
  value: string
): string {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",

    timeStyle: "short",

    timeZone: "Africa/Lagos",
  }).format(new Date(value));
}

export function formatHistoryValue(
  value: unknown
): string {
  if (
    value === null ||
    value === undefined
  ) {
    return "Not configured";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "string") {
    return value.length > 0
      ? value
      : "Empty";
  }

  if (typeof value === "number") {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value
      .map(formatHistoryValue)
      .join(", ");
  }

  if (typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }

  return String(value);
}

function normalizeValue(
  value: unknown
): unknown {
  if (Array.isArray(value)) {
    return value.map(normalizeValue);
  }

  if (
    value !== null &&
    typeof value === "object"
  ) {
    const entries = Object.entries(value)
      .sort(([first], [second]) =>
        first.localeCompare(second)
      )
      .map(([key, item]) => [
        key,
        normalizeValue(item),
      ]);

    return Object.fromEntries(entries);
  }

  return value;
}

function valuesEqual(
  first: unknown,
  second: unknown
): boolean {
  return (
    JSON.stringify(normalizeValue(first)) ===
    JSON.stringify(normalizeValue(second))
  );
}

export function getSettingsHistoryDifferences(
  record: SettingsHistoryRecord
): SettingsHistoryDifference[] {
  if (record.source !== "FULL_HISTORY") {
    return [];
  }

  const previous =
    record.previousValue ?? {};

  const next =
    record.newValue ?? {};

  const fields = new Set([
    ...Object.keys(previous),
    ...Object.keys(next),
  ]);

  return Array.from(fields)
    .sort()
    .filter(
      (field) =>
        !valuesEqual(
          previous[field],
          next[field]
        )
    )
    .map((field) => ({
      field,

      label:
        humanizeHistoryField(field),

      previousValue:
        previous[field],

      newValue:
        next[field],
    }));
}

export function getHistoryTotalPages(
  total: number,
  pageSize: number
): number {
  if (pageSize <= 0) {
    return 1;
  }

  return Math.max(
    1,
    Math.ceil(total / pageSize)
  );
}