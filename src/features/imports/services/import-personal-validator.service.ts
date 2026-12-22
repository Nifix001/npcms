
import "server-only";

import { z } from "zod";

import type {
  ResolvedImportParticipant,
  ImportValidationIssue,
  ImportValidationErrorCode,
} from "../types/import-validation.types";

import type {
  PersonalValidationResult,
} from "../types/validated-registration.types";

import {
  importDateSchema,
} from "../schemas/import-parser.schema";

const GENDER_VALUES = [
  "MALE",
  "FEMALE",
] as const;

const SHIRT_SIZE_VALUES = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "",
] as const;

const personalSchema = z.object({
surname: z
  .string()
  .trim()
  .min(2)
  .max(100),

firstName: z
  .string()
  .trim()
  .min(2)
  .max(100),

  otherNames: z.string().trim(),

  nickname: z.string().trim(),

dateOfBirth: importDateSchema.refine(
  (value) => value >= "1900-01-01",
  "Date of birth is outside the supported range."
),

  gender: z.enum(GENDER_VALUES),

nationality: z
  .string()
  .trim()
  .min(2)
  .max(100),

placeOfBirth: z
  .string()
  .trim()
  .min(2)
  .max(200),

  nin: z.string().trim(),

  email: z.string().trim().email().or(z.literal("")),

  phone: z.string().trim(),

admissionNumber: z
  .string()
  .trim()
  .min(1)
  .max(100),

  yearAdmitted: z.string().regex(
    /^\d{4}$/,
    "Admission year must contain four digits."
  ),

  hobbies: z.string().trim(),
});

const measurementSchema = z.object({
  height: z
    .number()
    .finite()
    .gt(0)
    .max(250),

  weight: z
    .number()
    .finite()
    .gt(0)
    .max(300),

  shoeSize: z.string().trim().min(1),

  shirtSize: z.enum(SHIRT_SIZE_VALUES),
});

const PERSONAL_FIELD_LABELS: Record<
  string,
  string
> = {
  surname: "Surname",
  firstName: "First Name",
  otherNames: "Other Names",
  nickname: "Nickname",
  dateOfBirth: "Date of Birth",
  gender: "Gender",
  nationality: "Nationality",
  placeOfBirth: "Place of Birth",
  nin: "NIN",
  email: "Email",
  phone: "Phone",
  admissionNumber: "Admission Number",
  yearAdmitted: "Year Admitted",
  hobbies: "Hobbies",
};

const MEASUREMENT_FIELD_LABELS: Record<
  string,
  string
> = {
  height: "Height (cm)",
  weight: "Weight (kg)",
  shoeSize: "Shoe Size",
  shirtSize: "Shirt Size",
};

function getNigeriaDate(): string {
  const parts = new Intl.DateTimeFormat(
    "en-GB",
    {
      timeZone: "Africa/Lagos",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }
  ).formatToParts(new Date());

  const getPart = (type: string) =>
    parts.find(
      (part) => part.type === type
    )?.value ?? "";

  return [
    getPart("year"),
    getPart("month"),
    getPart("day"),
  ].join("-");
}

function createIssue(
  participant: ResolvedImportParticipant,

  code: ImportValidationErrorCode,

  field: string,

  label: string,

  message: string
): ImportValidationIssue {
  return {
    code,

    severity: "ERROR",

    message,

    source: {
      ...participant.input.source,
      column: label,
    },

    participantRef:
      participant.input.participantRef,

    field,
  };
}

export function validateImportPersonalInformation(
  participant: ResolvedImportParticipant
): PersonalValidationResult {
  const issues: ImportValidationIssue[] = [];

  const input = participant.input.personal;

  const measurements =
    participant.input.measurements;

  const personalResult =
    personalSchema.safeParse({
      surname: input.surname,

      firstName: input.firstName,

      otherNames: input.otherNames ?? "",

      nickname: input.nickname ?? "",

      dateOfBirth: input.dateOfBirth,

      gender: input.gender.trim().toUpperCase(),

      nationality: input.nationality,

      placeOfBirth: input.placeOfBirth,

      nin: input.nin?.trim() ?? "",

      email: input.email?.trim() ?? "",

      phone: input.phone?.trim() ?? "",

      admissionNumber: input.admissionNumber,

      yearAdmitted:
        input.yearAdmitted === null
          ? ""
          : String(input.yearAdmitted),

      hobbies: input.hobbies ?? "",
    });

  const measurementResult =
    measurementSchema.safeParse({
      height: measurements.height,

      weight: measurements.weight,

      shoeSize: measurements.shoeSize ?? "",

      shirtSize:
        measurements.shirtSize
          ?.trim()
          .toUpperCase() ?? "",
    });

  if (!personalResult.success) {
    for (const error of personalResult.error.issues) {
      const field = String(
        error.path[0] ?? "personal"
      );

      const label =
        PERSONAL_FIELD_LABELS[field] ??
        "Personal Information";

      issues.push(
        createIssue(
          participant,

          "INVALID_PERSONAL_INFORMATION",

          field,

          label,

          `${label} is missing or invalid.`
        )
      );
    }
  }

  if (!measurementResult.success) {
    for (
      const error
      of measurementResult.error.issues
    ) {
      const field = String(
        error.path[0] ?? "measurements"
      );

      const label =
        MEASUREMENT_FIELD_LABELS[field] ??
        "Measurements";

      issues.push(
        createIssue(
          participant,

          "INVALID_MEASUREMENT",

          field,

          label,

          `${label} is missing or outside the supported range.`
        )
      );
    }
  }

  if (personalResult.success) {
    const today = getNigeriaDate();

    const currentYear = Number(
      today.slice(0, 4)
    );

    const yearAdmitted = Number(
      personalResult.data.yearAdmitted
    );

    if (
      personalResult.data.dateOfBirth >= today
    ) {
      issues.push(
        createIssue(
          participant,

          "INVALID_PERSONAL_INFORMATION",

          "dateOfBirth",

          "Date of Birth",

          "Date of birth must be in the past."
        )
      );
    }

    if (
      yearAdmitted < 1990 ||
      yearAdmitted > currentYear
    ) {
      issues.push(
        createIssue(
          participant,

          "INVALID_PERSONAL_INFORMATION",

          "yearAdmitted",

          "Year Admitted",

          "Admission year is outside the supported range."
        )
      );
    }

    const birthYear = Number(
      personalResult.data.dateOfBirth.slice(
        0,
        4
      )
    );

    if (yearAdmitted < birthYear) {
      issues.push(
        createIssue(
          participant,

          "INVALID_PERSONAL_INFORMATION",

          "yearAdmitted",

          "Year Admitted",

          "Admission year cannot precede the participant's birth year."
        )
      );
    }
  }

  const hasPersonalErrors = issues.some(
    (issue) =>
      issue.code ===
      "INVALID_PERSONAL_INFORMATION"
  );

  const hasMeasurementErrors = issues.some(
    (issue) =>
      issue.code === "INVALID_MEASUREMENT"
  );

  return {
    personal:
      personalResult.success &&
      !hasPersonalErrors
        ? personalResult.data
        : null,

    measurements:
      measurementResult.success &&
      !hasMeasurementErrors
        ? {
            height: String(
              measurementResult.data.height
            ),

            weight: String(
              measurementResult.data.weight
            ),

            shoeSize:
              measurementResult.data.shoeSize,

            shirtSize:
              measurementResult.data.shirtSize,
          }
        : null,

    issues,
  };
}
