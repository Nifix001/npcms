
import { z } from "zod";

import type {
  TemplateReferenceData,
} from "../types/registration-template.types";

const registrationFieldSchema = z.object({
  key: z.string().min(1).max(100),
  label: z.string().min(1).max(200),

  type: z.enum([
    "text",
    "number",
    "select",
    "date",
    "boolean",
  ]),

  required: z.boolean().default(false),

  options: z.array(z.string()).optional(),
}).superRefine((field, context) => {
  if (
    field.type === "select" &&
    (!field.options || field.options.length === 0)
  ) {
    context.addIssue({
      code: "custom",
      path: ["options"],
      message: "Select fields must have options.",
    });
  }
});

const registrationFieldsSchema = z
  .array(registrationFieldSchema)
  .max(30);

export type TemplateRegistrationField =
  z.infer<typeof registrationFieldSchema>;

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
      `Unsupported registration field configuration: ${source}.`
    );
  }

  const keys = new Set<string>();

  for (const field of result.data) {
    if (keys.has(field.key)) {
      throw new Error(
        `Duplicate registration field key in ${source}.`
      );
    }

    keys.add(field.key);
  }

  return result.data;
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
