
import {
  registrationFieldsSchema,
} from "@/features/sports-events/schemas/sports-events.schema";

import type {
  RegistrationField,
} from "@/features/sports-events/schemas/sports-events.schema";

import type {
  TemplateReferenceData,
} from "../types/registration-template.types";

export type TemplateRegistrationField =
  Omit<RegistrationField, "required"> & {
    required: boolean;
  };

export interface ScopedRegistrationField
  extends TemplateRegistrationField {
  scope: "SPORT" | "EVENT";
  sportCode: string;
  sportName: string;
  eventCode: string | null;
  eventName: string | null;
}

export interface DynamicAttributeColumn {
  key: string;
  header: string;
  fieldKey: string;
  label: string;
  definitions: ScopedRegistrationField[];
}

export function parseTemplateRegistrationFields(
  value: unknown,
  source: string
): TemplateRegistrationField[] {
  const result =
    registrationFieldsSchema.safeParse(value);

  if (!result.success) {
    throw new Error(
      `Invalid registration field configuration: ${source}.`
    );
  }

  return result.data.map((field) => ({
    ...field,
    required: field.required ?? false,
  }));
}

export function getScopedRegistrationFields(
  reference: TemplateReferenceData
): ScopedRegistrationField[] {
  const result: ScopedRegistrationField[] = [];

  const sportsById = new Map(
    reference.sports.map((sport) => [
      sport.id,
      sport,
    ])
  );

  for (const sport of reference.sports) {
    const fields = parseTemplateRegistrationFields(
      sport.registrationFields,
      sport.name
    );

    for (const field of fields) {
      result.push({
        ...field,
        scope: "SPORT",
        sportCode: sport.code,
        sportName: sport.name,
        eventCode: null,
        eventName: null,
      });
    }
  }

  for (const event of reference.events) {
    const sport = sportsById.get(event.sportId);

    if (!sport) continue;

    const fields = parseTemplateRegistrationFields(
      event.registrationFields,
      `${sport.name} / ${event.name}`
    );

    for (const field of fields) {
      result.push({
        ...field,
        scope: "EVENT",
        sportCode: sport.code,
        sportName: sport.name,
        eventCode: event.code,
        eventName: event.name,
      });
    }
  }

  return result;
}

export function getDynamicAttributeColumns(
  fields: ScopedRegistrationField[]
): DynamicAttributeColumn[] {
  const columns =
    new Map<string, DynamicAttributeColumn>();

  for (const field of fields) {
    const key = `attribute:${field.key}`;

    const existing = columns.get(key);

    if (existing) {
      existing.definitions.push(field);
      continue;
    }

    columns.set(key, {
      key,
      header: `Attribute: ${field.key}`,
      fieldKey: field.key,
      label: field.label,
      definitions: [field],
    });
  }

  return Array.from(columns.values()).sort(
    (a, b) => a.fieldKey.localeCompare(b.fieldKey)
  );
}
