import {
  describe,
  expect,
  it,
} from "vitest";

import {
  secureExportRequestSchema,
  secureExportDownloadSchema,
} from "../schemas/secure-export.schema";

const REQUEST_ID =
  "11111111-1111-4111-8111-111111111111";

const EDITION_ID =
  "22222222-2222-4222-8222-222222222222";

const STATE_ID =
  "33333333-3333-4333-8333-333333333333";

const JOB_ID =
  "44444444-4444-4444-8444-444444444444";

const configuration = {
  editionId: EDITION_ID,
  stateId: STATE_ID,
  reportType: "PARTICIPANTS",
  fileFormat: "XLSX",
  filters: {},
};

const validRequest = {
  requestId: REQUEST_ID,
  configuration,
  options: {},
};

describe("Secure export request validation", () => {
  it("accepts a valid request", () => {
    expect(
      secureExportRequestSchema.safeParse(
        validRequest
      ).success
    ).toBe(true);
  });

  it("rejects an invalid request identifier", () => {
    expect(
      secureExportRequestSchema.safeParse({
        ...validRequest,
        requestId: "invalid",
      }).success
    ).toBe(false);
  });

  it("rejects client-supplied administrator identities", () => {
    expect(
      secureExportRequestSchema.safeParse({
        ...validRequest,
        actorId: JOB_ID,
      }).success
    ).toBe(false);
  });

  it("rejects client-supplied storage paths", () => {
    expect(
      secureExportRequestSchema.safeParse({
        ...validRequest,
        storagePath: "another-admin/report.xlsx",
      }).success
    ).toBe(false);
  });

  it("rejects client-supplied job status", () => {
    expect(
      secureExportRequestSchema.safeParse({
        ...validRequest,
        status: "COMPLETED",
      }).success
    ).toBe(false);
  });

  it("rejects unsupported export options", () => {
    expect(
      secureExportRequestSchema.safeParse({
        ...validRequest,

        options: {
          includeRawFingerprints: true,
        },
      }).success
    ).toBe(false);
  });

  it("accepts valid participant columns", () => {
    expect(
      secureExportRequestSchema.safeParse({
        ...validRequest,

        options: {
          columns: [
            "registrationId",
            "surname",
            "firstName",
          ],

          includeSportEntries: true,
        },
      }).success
    ).toBe(true);
  });

  it.each([
    "nin",
    "fullNin",
    "ninCiphertext",
    "fingerprintTemplate",
    "password",
    "storagePath",
    "serviceRoleKey",
  ])(
    "rejects sensitive column: %s",
    (column) => {
      expect(
        secureExportRequestSchema.safeParse({
          ...validRequest,

          options: {
            columns: [
              "registrationId",
              column,
            ],
          },
        }).success
      ).toBe(false);
    }
  );

  it("rejects spreadsheet columns for aggregate reports", () => {
    expect(
      secureExportRequestSchema.safeParse({
        ...validRequest,

        configuration: {
          ...configuration,
          reportType: "SCHOOLS",
        },

        options: {
          columns: ["registrationId"],
        },
      }).success
    ).toBe(false);
  });

  it("rejects PDF orientation for spreadsheets", () => {
    expect(
      secureExportRequestSchema.safeParse({
        ...validRequest,

        options: {
          orientation: "landscape",
        },
      }).success
    ).toBe(false);
  });

  it.each(["portrait", "landscape"])(
    "accepts PDF orientation %s",
    (orientation) => {
      expect(
        secureExportRequestSchema.safeParse({
          ...validRequest,

          configuration: {
            ...configuration,
            fileFormat: "PDF",
          },

          options: {
            orientation,
          },
        }).success
      ).toBe(true);
    }
  );

  it("rejects invalid PDF orientation", () => {
    expect(
      secureExportRequestSchema.safeParse({
        ...validRequest,

        configuration: {
          ...configuration,
          fileFormat: "PDF",
        },

        options: {
          orientation: "square",
        },
      }).success
    ).toBe(false);
  });

  it("rejects outstanding-only participant exports", () => {
    expect(
      secureExportRequestSchema.safeParse({
        ...validRequest,

        options: {
          outstandingOnly: true,
        },
      }).success
    ).toBe(false);
  });

  it.each([
    "VERIFICATION",
    "DOCUMENT_COMPLIANCE",
  ])(
    "accepts outstanding-only coverage for %s",
    (reportType) => {
      expect(
        secureExportRequestSchema.safeParse({
          ...validRequest,

          configuration: {
            ...configuration,
            reportType,
          },

          options: {
            outstandingOnly: true,
          },
        }).success
      ).toBe(true);
    }
  );
});

describe("Secure download request validation", () => {
  it("accepts a valid job identifier", () => {
    expect(
      secureExportDownloadSchema.safeParse({
        jobId: JOB_ID,
      }).success
    ).toBe(true);
  });

  it("rejects invalid job identifiers", () => {
    expect(
      secureExportDownloadSchema.safeParse({
        jobId: "invalid",
      }).success
    ).toBe(false);
  });

  it("rejects client-supplied expiry duration", () => {
    expect(
      secureExportDownloadSchema.safeParse({
        jobId: JOB_ID,
        expiresIn: 86400,
      }).success
    ).toBe(false);
  });

  it("rejects arbitrary storage paths", () => {
    expect(
      secureExportDownloadSchema.safeParse({
        jobId: JOB_ID,
        storagePath: "private/report.pdf",
      }).success
    ).toBe(false);
  });
});