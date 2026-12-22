
import "server-only";

import {
  registrationFieldsSchema,
} from "@/features/sports-events/schemas/sports-events.schema";

import type {
  RegistrationField,
} from "@/features/sports-events/schemas/sports-events.schema";

import type {
  ResolvedImportSportEntry,
  ImportValidationIssue,
  ImportValidationErrorCode,
} from "../types/import-validation.types";

import type {
  ValidatedAttributeValue,
} from "../types/validated-registration.types";

import {
  importDateSchema,
} from "../schemas/import-parser.schema";

import {
  normalizeImportNumber,
  normalizeImportBoolean,
} from "../utils/normalize-import-values";

interface AttributeValidationResult {
  attributes: Record<
    string,
    ValidatedAttributeValue
  >;

  issues: ImportValidationIssue[];
}

function createAttributeIssue(
  entry: ResolvedImportSportEntry,

  code: ImportValidationErrorCode,

  message: string,

  field?: string
): ImportValidationIssue {
  return {
    code,

    severity: "ERROR",

    message,

    participantRef:
      entry.participantRef,

    source: {
      ...entry.source,

      ...(field
        ? {
            column: `Attribute: ${field}`,
          }
        : {}),
    },

    field,
  };
}

function isBlank(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    (
      typeof value === "string" &&
      value.trim() === ""
    )
  );
}

function getRegistrationRequirements(
  entry: ResolvedImportSportEntry
): {
  fields: Map<string, RegistrationField>;

  issues: ImportValidationIssue[];
} {
  const issues: ImportValidationIssue[] = [];

  const fields =
    new Map<string, RegistrationField>();

  const sportResult =
    registrationFieldsSchema.safeParse(
      entry.sport.registrationFields
    );

  const eventResult =
    registrationFieldsSchema.safeParse(
      entry.event?.registrationFields ?? []
    );

  if (
    !sportResult.success ||
    !eventResult.success
  ) {
    issues.push(
      createAttributeIssue(
        entry,

        "INVALID_REGISTRATION_CONFIGURATION",

        "The selected sport or event has an invalid registration configuration."
      )
    );

    return { fields, issues };
  }

  for (const field of sportResult.data) {
    fields.set(field.key, {
      ...field,

      required: field.required ?? false,
    });
  }

  for (const field of eventResult.data) {
    const existing = fields.get(field.key);

    if (!existing) {
      fields.set(field.key, {
        ...field,

        required: field.required ?? false,
      });

      continue;
    }

    if (existing.type !== field.type) {
      issues.push(
        createAttributeIssue(
          entry,

          "INVALID_REGISTRATION_CONFIGURATION",

          "Sport and event requirements define incompatible field types.",

          field.key
        )
      );

      continue;
    }

    let options = field.options;

    if (field.type === "select") {
      const sportOptions =
        existing.options ?? [];

      const eventOptions =
        field.options ?? [];

      options = sportOptions.filter(
        (option) =>
          eventOptions.includes(option)
      );

      if (options.length === 0) {
        issues.push(
          createAttributeIssue(
            entry,

            "INVALID_REGISTRATION_CONFIGURATION",

            "Sport and event requirements have no compatible options.",

            field.key
          )
        );

        continue;
      }
    }

    fields.set(field.key, {
      ...existing,

      ...field,

      options,

      required: Boolean(
        existing.required ||
        field.required
      ),
    });
  }

  return {
    fields,
    issues,
  };
}

function validateAttributeValue(
  value: unknown,

  field: RegistrationField
): ValidatedAttributeValue {
  switch (field.type) {
    case "text": {
      if (typeof value !== "string") {
        throw new Error("Invalid text.");
      }

      const text = value
        .trim()
        .normalize("NFC");

      if (
        text.length === 0 ||
        text.length > 1000 ||
        /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(
          text
        )
      ) {
        throw new Error("Invalid text.");
      }

      return text;
    }

    case "number": {
      const number =
        normalizeImportNumber(value);

      if (
        number === null ||
        !Number.isFinite(number)
      ) {
        throw new Error("Invalid number.");
      }

      return number;
    }

    case "boolean": {
      const boolean =
        normalizeImportBoolean(value);

      if (boolean === null) {
        throw new Error("Invalid boolean.");
      }

      return boolean;
    }

    case "date": {
      const result =
        importDateSchema.safeParse(value);

      if (!result.success) {
        throw new Error("Invalid date.");
      }

      return result.data;
    }

    case "select": {
      if (typeof value !== "string") {
        throw new Error("Invalid selection.");
      }

      const selected = value.trim();

      if (
        !field.options?.includes(selected)
      ) {
        throw new Error("Invalid selection.");
      }

      return selected;
    }

    default:
      throw new Error(
        "Unsupported attribute type."
      );
  }
}

export function validateImportSportAttributes(
  entry: ResolvedImportSportEntry
): AttributeValidationResult {
  const requirements =
    getRegistrationRequirements(entry);

  const issues = [...requirements.issues];

  const attributes: Record<
    string,
    ValidatedAttributeValue
  > = Object.create(null);

  if (issues.length > 0) {
    return {
      attributes: {},
      issues,
    };
  }

  for (
    const [key, value]
    of Object.entries(entry.attributes)
  ) {
    if (isBlank(value)) {
      continue;
    }

    if (!requirements.fields.has(key)) {
      issues.push(
        createAttributeIssue(
          entry,

          "UNKNOWN_ATTRIBUTE",

          "This attribute is not supported by the selected sport or event.",

          key
        )
      );
    }
  }

  for (
    const [key, field]
    of requirements.fields
  ) {
    const value =
      Object.prototype.hasOwnProperty.call(
        entry.attributes,
        key
      )
        ? entry.attributes[key]
        : undefined;

    if (isBlank(value)) {
      if (field.required) {
        issues.push(
          createAttributeIssue(
            entry,

            "REQUIRED_ATTRIBUTE",

            `${field.label} is required.`,

            key
          )
        );
      }

      continue;
    }

    try {
      attributes[key] =
        validateAttributeValue(
          value,
          field
        );
    } catch {
      issues.push(
        createAttributeIssue(
          entry,

          "INVALID_ATTRIBUTE",

          `${field.label} contains an invalid value.`,

          key
        )
      );
    }
  }

  return {
    attributes: { ...attributes },

    issues,
  };
}
