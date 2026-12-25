import {
  describe,
  expect,
  it,
} from "vitest";

import {
  sanitizeSpreadsheetValue,
  formatExportStatus,
  formatNigeriaDateTime,
} from "../utils/spreadsheet-safety";

describe("Spreadsheet export security", () => {
  describe("Formula injection prevention", () => {
    it.each([
      "=SUM(1,2)",
      "+SUM(1,2)",
      "-SUM(1,2)",
      "@SUM(1,2)",
      "=1+1",
      "   =1+1",
      "\t=1+1",
      "\r=1+1",
      "\n=1+1",
      "\u200B=1+1",
      "\uFEFF=1+1",
      "＝1+1",
      "＋1+1",
      "＠SUM(1,2)",
    ])(
      "neutralizes unsafe spreadsheet value: %j",
      (value) => {
        const result =
          sanitizeSpreadsheetValue(value);

        expect(typeof result).toBe("string");

        expect(result).toMatch(/^'/);
      }
    );
  });

  describe("Valid spreadsheet values", () => {
    it.each([
      "Adeyemi",
      "Oluwanifemi",
      "Federal Government College",
      "NPCMS-2027-OND-000001",
      "O'Connor",
      "Mary-Jane",
      "Football; Athletics",
      "Akure, Ondo State",
    ])(
      "preserves legitimate text: %s",
      (value) => {
        expect(
          sanitizeSpreadsheetValue(value)
        ).toBe(value);
      }
    );

    it("preserves positive numbers", () => {
      expect(
        sanitizeSpreadsheetValue(150)
      ).toBe(150);
    });

    it("preserves zero", () => {
      expect(
        sanitizeSpreadsheetValue(0)
      ).toBe(0);
    });

    it("preserves negative numeric values", () => {
      expect(
        sanitizeSpreadsheetValue(-25)
      ).toBe(-25);
    });

    it("preserves decimal numbers", () => {
      expect(
        sanitizeSpreadsheetValue(45.75)
      ).toBe(45.75);
    });

    it("handles null values", () => {
      expect(
        sanitizeSpreadsheetValue(null)
      ).toBe("");
    });

    it("handles undefined values", () => {
      expect(
        sanitizeSpreadsheetValue(undefined)
      ).toBe("");
    });

    it("does not return NaN as a numeric cell", () => {
      expect(
        typeof sanitizeSpreadsheetValue(NaN)
      ).toBe("string");
    });

    it("does not return Infinity as a numeric cell", () => {
      expect(
        typeof sanitizeSpreadsheetValue(Infinity)
      ).toBe("string");
    });

    it("removes null characters", () => {
      const result =
        sanitizeSpreadsheetValue(
          "Ade\u0000yemi"
        );

      expect(result).toBe("Adeyemi");
    });
  });

  describe("Export formatting", () => {
    it("formats uppercase status values", () => {
      expect(
        formatExportStatus("VERIFIED")
      ).toBe("Verified");
    });

    it("formats multi-word status values", () => {
      expect(
        formatExportStatus("NOT_ENROLLED")
      ).toBe("Not Enrolled");
    });

    it("formats dates using Nigerian time", () => {
      const result =
        formatNigeriaDateTime(
          "2027-01-15T23:30:00.000Z"
        );

      expect(result).toContain("16");
      expect(result).toContain("2027");
    });
  });
});