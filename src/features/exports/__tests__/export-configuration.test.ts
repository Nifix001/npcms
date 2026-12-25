import {
  describe,
  expect,
  it,
} from "vitest";

import {
  exportConfigurationSchema,
  exportRecordFiltersSchema,
} from "../schemas/export-configuration.schema";

import {
  EXPORT_REPORT_TYPES,
  EXPORT_FILE_FORMATS,
} from "../constants/export.constants";

const EDITION_ID =
  "11111111-1111-4111-8111-111111111111";

const STATE_ID =
  "22222222-2222-4222-8222-222222222222";

const SCHOOL_ID =
  "33333333-3333-4333-8333-333333333333";

const SPORT_ID =
  "44444444-4444-4444-8444-444444444444";

const EVENT_ID =
  "55555555-5555-4555-8555-555555555555";

const validConfiguration = {
  editionId: EDITION_ID,
  stateId: STATE_ID,
  reportType: "PARTICIPANTS",
  fileFormat: "XLSX",
  filters: {},
};

describe("Export configuration validation", () => {
  it("accepts a valid participant export", () => {
    const result =
      exportConfigurationSchema.safeParse(
        validConfiguration
      );

    expect(result.success).toBe(true);
  });

  it.each(EXPORT_FILE_FORMATS)(
    "accepts supported format %s",
    (fileFormat) => {
      const result =
        exportConfigurationSchema.safeParse({
          ...validConfiguration,
          fileFormat,
        });

      expect(result.success).toBe(true);
    }
  );

  it.each(EXPORT_REPORT_TYPES)(
    "accepts supported report type %s",
    (reportType) => {
      const result =
        exportConfigurationSchema.safeParse({
          ...validConfiguration,

          reportType,

          stateId:
            reportType === "NATIONAL_SUMMARY"
              ? null
              : STATE_ID,
        });

      expect(result.success).toBe(true);
    }
  );

  it("rejects invalid edition identifiers", () => {
    const result =
      exportConfigurationSchema.safeParse({
        ...validConfiguration,
        editionId: "invalid-edition",
      });

    expect(result.success).toBe(false);
  });

  it("rejects invalid state identifiers", () => {
    const result =
      exportConfigurationSchema.safeParse({
        ...validConfiguration,
        stateId: "invalid-state",
      });

    expect(result.success).toBe(false);
  });

  it("rejects unsupported file formats", () => {
    const result =
      exportConfigurationSchema.safeParse({
        ...validConfiguration,
        fileFormat: "EXE",
      });

    expect(result.success).toBe(false);
  });

  it("rejects unsupported report categories", () => {
    const result =
      exportConfigurationSchema.safeParse({
        ...validConfiguration,
        reportType: "PRIVATE_IDENTITIES",
      });

    expect(result.success).toBe(false);
  });

  it("rejects unknown configuration properties", () => {
    const result =
      exportConfigurationSchema.safeParse({
        ...validConfiguration,
        bypassAuthorization: true,
      });

    expect(result.success).toBe(false);
  });

  it("rejects national summaries restricted to one state", () => {
    const result =
      exportConfigurationSchema.safeParse({
        ...validConfiguration,
        reportType: "NATIONAL_SUMMARY",
        stateId: STATE_ID,
      });

    expect(result.success).toBe(false);
  });

  it("rejects school filters without a state scope", () => {
    const result =
      exportConfigurationSchema.safeParse({
        ...validConfiguration,
        stateId: null,

        filters: {
          schoolId: SCHOOL_ID,
        },
      });

    expect(result.success).toBe(false);
  });

  it("rejects event filters without a sport", () => {
    const result =
      exportRecordFiltersSchema.safeParse({
        eventId: EVENT_ID,
      });

    expect(result.success).toBe(false);
  });

  it("accepts a sport and event filter together", () => {
    const result =
      exportRecordFiltersSchema.safeParse({
        sportId: SPORT_ID,
        eventId: EVENT_ID,
      });

    expect(result.success).toBe(true);
  });

  it("rejects reversed date ranges", () => {
    const result =
      exportRecordFiltersSchema.safeParse({
        dateFrom: "2027-03-01",
        dateTo: "2027-01-01",
      });

    expect(result.success).toBe(false);
  });

  it("accepts a valid date range", () => {
    const result =
      exportRecordFiltersSchema.safeParse({
        dateFrom: "2027-01-01",
        dateTo: "2027-03-01",
      });

    expect(result.success).toBe(true);
  });

  it("rejects invalid calendar dates", () => {
    const result =
      exportRecordFiltersSchema.safeParse({
        dateFrom: "2027-02-30",
      });

    expect(result.success).toBe(false);
  });

  it("rejects unknown filter fields", () => {
    const result =
      exportRecordFiltersSchema.safeParse({
        includeFullNin: true,
      });

    expect(result.success).toBe(false);
  });

  it.each([
    "SCHOOLS",
    "STATES",
    "SPORTS",
    "NATIONAL_SUMMARY",
  ])(
    "rejects participant filters for %s",
    (reportType) => {
      const result =
        exportConfigurationSchema.safeParse({
          ...validConfiguration,

          reportType,

          stateId:
            reportType === "NATIONAL_SUMMARY"
              ? null
              : STATE_ID,

          filters: {
            gender: "MALE",
          },
        });

      expect(result.success).toBe(false);
    }
  );
});