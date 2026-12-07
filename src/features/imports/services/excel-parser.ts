
import ExcelJS from "exceljs";

import {
  participantSchema,
  participantDefaults,
} from "@/features/participants/schemas/participant.schema";

import type {
  Participant,
} from "@/features/participants/types/participant.types";

import type {
  School,
} from "@/features/schools/types/school.types";

import type {
  AdminProfile,
} from "@/types/auth.types";

import {
  IMPORT_COLUMNS,
  MAX_IMPORT_FILE_SIZE,
  MAX_IMPORT_ROWS,
} from "../constants/import-columns";

import type { ImportRow } from "../types/import.types";

function readCell(cell: ExcelJS.Cell): string {
  const value = cell.value;

  if (value === null || value === undefined) {
    return "";
  }

  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  if (typeof value === "object") {
    if ("formula" in value || "sharedFormula" in value) {
      throw new Error("Excel formulas are not allowed.");
    }

    if ("richText" in value) {
      return value.richText
        .map((item) => item.text)
        .join("")
        .trim();
    }

    if ("text" in value) {
      return String(value.text).trim();
    }

    throw new Error("Unsupported Excel cell value.");
  }

  return String(value).trim();
}

function duplicateKey(
  schoolId: string,
  admissionNumber: string
) {
  return `${schoolId}:${admissionNumber.trim().toLowerCase()}`;
}

export async function parseParticipantSpreadsheet(
  file: File,
  schools: School[],
  participants: Participant[],
  admin: AdminProfile
): Promise<ImportRow[]> {
  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    throw new Error("Only XLSX spreadsheets are supported.");
  }

  if (file.size > MAX_IMPORT_FILE_SIZE) {
    throw new Error("The spreadsheet must not exceed 5 MB.");
  }

  const workbook = new ExcelJS.Workbook();

  await workbook.xlsx.load(await file.arrayBuffer());

  const worksheet = workbook.getWorksheet("Participants");

  if (!worksheet) {
    throw new Error(
      "The Participants worksheet is missing. Use the official NPCMS template."
    );
  }

  const header = worksheet.getRow(1);

  IMPORT_COLUMNS.forEach((column, index) => {
    const actual = readCell(header.getCell(index + 1));

    if (actual !== column.header) {
      throw new Error(
        `Invalid column ${index + 1}. Expected "${column.header}".`
      );
    }
  });

  const activeSchools = schools.filter(
    (school) => !school.deletedAt
  );

  const existingKeys = new Set(
    participants
      .filter((participant) => !participant.deletedAt)
      .map((participant) =>
        duplicateKey(
          participant.schoolId,
          participant.admissionNumber
        )
      )
  );

  const spreadsheetKeys = new Set<string>();

  const results: ImportRow[] = [];

  worksheet.eachRow(
    { includeEmpty: false },
    (row, rowNumber) => {
      if (rowNumber === 1) return;

      const populated = IMPORT_COLUMNS.some(
        (_, index) => {
          const value = row.getCell(index + 1).value;

          return (
            value !== null &&
            value !== undefined &&
            value !== ""
          );
        }
      );

      if (!populated) return;

      if (results.length >= MAX_IMPORT_ROWS) {
        throw new Error(
          `A maximum of ${MAX_IMPORT_ROWS} participants can be imported at once.`
        );
      }

      const raw: Record<string, string> = {};
      const errors: string[] = [];

      IMPORT_COLUMNS.forEach((column, index) => {
        try {
          raw[column.key] = readCell(
            row.getCell(index + 1)
          );
        } catch (error) {
          raw[column.key] = "";

          errors.push(
            `${column.header}: ${
              error instanceof Error
                ? error.message
                : "Invalid value."
            }`
          );
        }
      });

      const stateId = (raw.stateId ?? "").toUpperCase();

      const schoolCode =
        (raw.schoolCode ?? "").toUpperCase();

      const school = activeSchools.find(
        (item) =>
          item.schoolCode.toUpperCase() === schoolCode
      );

      if (!school) {
        errors.push("School code does not exist.");
      }

      if (school && school.stateId !== stateId) {
        errors.push(
          "The selected school does not belong to this state."
        );
      }

      if (
        admin.role === "STATE_ADMIN" &&
        stateId !== admin.stateId
      ) {
        errors.push(
          "You cannot register participants outside your assigned state."
        );
      }

      const candidate = {
        ...participantDefaults,
        ...raw,

        stateId,

        schoolId: school?.id ?? "",
        schoolName: school?.name ?? "",
        schoolAddress: school?.address ?? "",

        gender: (raw.gender ?? "").toUpperCase(),

        shirtSize: (raw.shirtSize ?? "").toUpperCase(),

        position: (raw.position ?? "").toUpperCase(),

        passportPhoto: "",
        signedForm: "",
      };

      const parsed = participantSchema.safeParse(candidate);

      if (!parsed.success) {
        parsed.error.issues.forEach((issue) => {
          errors.push(
            `${issue.path.join(".")}: ${issue.message}`
          );
        });
      }

      let duplicate = false;

      if (
        errors.length === 0 &&
        parsed.success &&
        school
      ) {
        const key = duplicateKey(
          school.id,
          parsed.data.admissionNumber
        );

        if (existingKeys.has(key)) {
          duplicate = true;

          errors.push(
            "Admission number already exists in this school."
          );
        } else if (spreadsheetKeys.has(key)) {
          duplicate = true;

          errors.push(
            "Duplicate admission number in this spreadsheet."
          );
        } else {
          spreadsheetKeys.add(key);
        }
      }

      results.push({
        rowNumber,

        participantName: [
          raw.surname,
          raw.firstName,
          raw.otherNames,
        ].filter(Boolean).join(" "),

        schoolName: school?.name ?? schoolCode,
        stateId,

        status: duplicate
          ? "DUPLICATE"
          : errors.length > 0
            ? "INVALID"
            : "VALID",

        errors,

        data:
          parsed.success && errors.length === 0
            ? parsed.data
            : null,
      });
    }
  );

  if (!results.length) {
    throw new Error(
      "No participant records were found in the spreadsheet."
    );
  }

  return results;
}
