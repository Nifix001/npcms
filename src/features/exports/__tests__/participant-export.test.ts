import {
  describe,
  expect,
  it,
} from "vitest";

import {
  participantExportRequestSchema,
} from "../schemas/participant-export.schema";

import {
  PARTICIPANT_EXPORT_COLUMNS,
  DEFAULT_PARTICIPANT_EXPORT_COLUMNS,
} from "../constants/participant-export.constants";

const configuration = {
  editionId:
    "11111111-1111-4111-8111-111111111111",

  stateId:
    "22222222-2222-4222-8222-222222222222",

  reportType: "PARTICIPANTS",
  fileFormat: "XLSX",
  filters: {},
};

const validRequest = {
  configuration,

  columns: [
    "registrationId",
    "surname",
    "firstName",
  ],

  includeSportEntries: true,
};

describe("Participant export validation", () => {
  it("accepts valid Excel requests", () => {
    expect(
      participantExportRequestSchema.safeParse(
        validRequest
      ).success
    ).toBe(true);
  });

  it("accepts valid CSV requests", () => {
    expect(
      participantExportRequestSchema.safeParse({
        ...validRequest,

        configuration: {
          ...configuration,
          fileFormat: "CSV",
        },
      }).success
    ).toBe(true);
  });

  it("rejects PDF requests sent to the spreadsheet generator", () => {
    expect(
      participantExportRequestSchema.safeParse({
        ...validRequest,

        configuration: {
          ...configuration,
          fileFormat: "PDF",
        },
      }).success
    ).toBe(false);
  });

  it("rejects empty column selections", () => {
    expect(
      participantExportRequestSchema.safeParse({
        ...validRequest,
        columns: [],
      }).success
    ).toBe(false);
  });

  it("requires registration ID", () => {
    expect(
      participantExportRequestSchema.safeParse({
        ...validRequest,

        columns: [
          "surname",
          "firstName",
        ],
      }).success
    ).toBe(false);
  });

  it("rejects duplicate columns", () => {
    expect(
      participantExportRequestSchema.safeParse({
        ...validRequest,

        columns: [
          "registrationId",
          "surname",
          "surname",
        ],
      }).success
    ).toBe(false);
  });

  it("accepts the default column selection", () => {
    expect(
      participantExportRequestSchema.safeParse({
        ...validRequest,

        columns:
          DEFAULT_PARTICIPANT_EXPORT_COLUMNS,
      }).success
    ).toBe(true);
  });

  it("accepts all authorized export columns", () => {
    expect(
      participantExportRequestSchema.safeParse({
        ...validRequest,

        columns:
          PARTICIPANT_EXPORT_COLUMNS.map(
            (column) => column.key
          ),
      }).success
    ).toBe(true);
  });

  it("supports exports without separate sport entries", () => {
    expect(
      participantExportRequestSchema.safeParse({
        ...validRequest,

        includeSportEntries: false,
      }).success
    ).toBe(true);
  });

  it("rejects unrelated report categories", () => {
    expect(
      participantExportRequestSchema.safeParse({
        ...validRequest,

        configuration: {
          ...configuration,
          reportType: "VERIFICATION",
        },
      }).success
    ).toBe(false);
  });

  it("does not expose sensitive identity fields in the column catalogue", () => {
    const columns =
      PARTICIPANT_EXPORT_COLUMNS.map(
        (column) =>
          column.key.toLowerCase()
      );

    for (const column of columns) {
      expect(column).not.toMatch(
        /nin|fingerprint|password|ciphertext|secret|storagepath/
      );
    }
  });
});