import { z } from "zod";

import {
  EXPORT_REPORT_TYPES,
  EXPORT_FILE_FORMATS,
} from "../constants/export.constants";

import {
  PARTICIPANT_FILTER_REPORTS,
} from "../types/export-configuration.types";

export const exportRecordFiltersSchema =
  z.object({
    schoolId:
      z.string().uuid().optional(),

    sportId:
      z.string().uuid().optional(),

    eventId:
      z.string().uuid().optional(),

    gender:
      z.enum([
        "MALE",
        "FEMALE",
      ]).optional(),

    verificationStatus:
      z.enum([
        "PENDING",
        "VERIFIED",
        "REJECTED",
      ]).optional(),

    biometricStatus:
      z.enum([
        "ENROLLED",
        "NOT_ENROLLED",
        "EXEMPTED",
      ]).optional(),

    dateFrom:
      z.iso.date().optional(),

    dateTo:
      z.iso.date().optional(),
  })
  .strict()
  .superRefine((filters, context) => {
    if (
      filters.eventId &&
      !filters.sportId
    ) {
      context.addIssue({
        code: "custom",

        path: ["eventId"],

        message:
          "Select a sport before selecting an event.",
      });
    }

    if (
      filters.dateFrom &&
      filters.dateTo &&
      filters.dateFrom > filters.dateTo
    ) {
      context.addIssue({
        code: "custom",

        path: ["dateTo"],

        message:
          "End date cannot precede start date.",
      });
    }
  });

export const exportConfigurationSchema =
  z.object({
    editionId:
      z.string().uuid(),

    stateId:
      z.string().uuid().nullable(),

    reportType:
      z.enum(EXPORT_REPORT_TYPES),

    fileFormat:
      z.enum(EXPORT_FILE_FORMATS),

    filters:
      exportRecordFiltersSchema.default({}),
  })
  .strict()
  .superRefine((value, context) => {
    if (
      value.reportType ===
        "NATIONAL_SUMMARY" &&
      value.stateId !== null
    ) {
      context.addIssue({
        code: "custom",

        path: ["stateId"],

        message:
          "National summary requires national scope.",
      });
    }

    if (
      value.filters.schoolId &&
      !value.stateId
    ) {
      context.addIssue({
        code: "custom",

        path: ["filters", "schoolId"],

        message:
          "Select a state before selecting a school.",
      });
    }

    if (
      !PARTICIPANT_FILTER_REPORTS.includes(
        value.reportType
      ) &&
      Object.values(value.filters).some(
        (value) => value !== undefined
      )
    ) {
      context.addIssue({
        code: "custom",

        path: ["filters"],

        message:
          "Advanced participant filters are unavailable for this report.",
      });
    }
  });

export const exportDependentOptionsSchema =
  z.object({
    editionId:
      z.string().uuid(),

    stateId:
      z.string().uuid().nullable(),

    sportId:
      z.string().uuid().nullable(),
  }).strict();