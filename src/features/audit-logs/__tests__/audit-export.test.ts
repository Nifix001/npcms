import {
  describe,
  expect,
  it,
} from "vitest";

import {
  sanitizeSpreadsheetCell,
  escapeCsvCell,
  createAuditCsv,
  createAuditExportFilename,
  formatAuditFieldName,
} from "../utils/audit-export.utils";

import {
  auditDetailsMetadataSchema,
  auditEventIdentifierSchema,
  auditExportFormatSchema,
} from "../schemas/audit-details.schema";

describe("Audit spreadsheet security", () => {

  it.each([
    "=SUM(A1:A2)",
    "+123",
    "-123",
    "@SUM(A1:A2)",
    "  =1+1",
    "\t=1+1",
    "\r=1+1",
    "\n=1+1",
  ])(
    "neutralizes formula-like input %s",
    (value) => {

      expect(
        sanitizeSpreadsheetCell(value)
      ).toBe(`'${value}`);

    }
  );

  it("preserves ordinary text", () => {

    expect(
      sanitizeSpreadsheetCell("Ondo State")
    ).toBe("Ondo State");

  });

  it("handles null values", () => {

    expect(
      sanitizeSpreadsheetCell(null)
    ).toBe("");

  });

  it("escapes embedded quotation marks", () => {

    expect(
      escapeCsvCell('School "A"')
    ).toBe('"School ""A"""');

  });

  it("quotes values containing commas", () => {

    expect(
      escapeCsvCell("Ondo, Nigeria")
    ).toBe('"Ondo, Nigeria"');

  });

  it("creates a CSV header for empty results", () => {

    const csv = createAuditCsv([]);

    expect(csv).toContain('"Event ID"');

    expect(csv).toContain('"Activity"');

    expect(csv).toContain('"Source"');

    expect(csv.charCodeAt(0)).toBe(0xFEFF);

  });

});

describe("Audit export formats", () => {

  it.each(["CSV", "XLSX"])(
    "accepts format %s",
    (format) => {

      expect(
        auditExportFormatSchema.safeParse(format)
          .success
      ).toBe(true);

    }
  );

  it.each(["PDF", "HTML", "EXE"])(
    "rejects format %s",
    (format) => {

      expect(
        auditExportFormatSchema.safeParse(format)
          .success
      ).toBe(false);

    }
  );

  it("creates a safe Excel filename", () => {

    expect(
      createAuditExportFilename(
        "XLSX",
        new Date("2026-12-29T10:00:00Z")
      )
    ).toBe(
      "NPCMS-Audit-Logs-2026-12-29T10-00-00-000Z.xlsx"
    );

  });

});

describe("Audit metadata security", () => {

  it("accepts approved metadata", () => {

    expect(
      auditDetailsMetadataSchema.safeParse({

        recordCount: 100,

        format: "CSV",

        bulk: true,

      }).success
    ).toBe(true);

  });

  it.each([
    { password: "secret" },
    { accessToken: "secret" },
    { fingerprint: "raw-data" },
    { email: "example@example.com" },
    { payload: { confidential: true } },
  ])(
    "rejects unapproved metadata",
    (metadata) => {

      expect(
        auditDetailsMetadataSchema.safeParse(
          metadata
        ).success
      ).toBe(false);

    }
  );

  it("rejects negative record counts", () => {

    expect(
      auditDetailsMetadataSchema.safeParse({
        recordCount: -1,
      }).success
    ).toBe(false);

  });

});

describe("Audit event identifiers", () => {

  const id =
    "550e8400-e29b-41d4-a716-446655440000";

  it.each([
    "CENTRALIZED",
    "ADMINISTRATOR_ACTIVITY",
    "SUPABASE_AUTH",
  ])(
    "accepts audit source %s",
    (source) => {

      expect(
        auditEventIdentifierSchema.safeParse({
          source,
          id,
        }).success
      ).toBe(true);

    }
  );

  it("rejects unsupported sources", () => {

    expect(
      auditEventIdentifierSchema.safeParse({
        source: "UNTRUSTED",
        id,
      }).success
    ).toBe(false);

  });

  it("rejects invalid event identifiers", () => {

    expect(
      auditEventIdentifierSchema.safeParse({
        source: "CENTRALIZED",
        id: "invalid",
      }).success
    ).toBe(false);

  });

});

describe("Audit field presentation", () => {

  it("formats database field names", () => {

    expect(
      formatAuditFieldName("verification_status")
    ).toBe("Verification status");

  });

  it("formats metadata field names", () => {

    expect(
      formatAuditFieldName("recordCount")
    ).toBe("Record Count");

  });

});