
import type ExcelJS from "exceljs";

import {
  TEMPLATE_SHEETS,
} from "../constants/registration-template-columns";

import {
  TEMPLATE_FORMATTING_COLORS as COLORS,
} from "../constants/template-validation.constants";

import {
  getTemplateEntryRanges,
} from "./excel-data-validation";

import type {
  TemplateReferenceData,
} from "../types/registration-template.types";

const PARTICIPANT_TEXT_COLUMNS = [
  "participantRef",
  "surname",
  "firstName",
  "otherNames",
  "nickname",
  "dateOfBirth",
  "nationality",
  "placeOfBirth",
  "nin",
  "email",
  "phone",
  "schoolCode",
  "admissionNumber",
  "hobbies",
  "shoeSize",
  "passportFilename",
] as const;

function applyTextColumnFormats(
  sheet: ExcelJS.Worksheet,
  keys: readonly string[]
) {
  for (const key of keys) {
    const column = sheet.getColumn(key);

    column.numFmt = "@";
  }
}

function formatEntryRows(
  sheet: ExcelJS.Worksheet,
  lastRow: number
) {
  const columnCount = sheet.columnCount;

  for (
    let rowNumber = 2;
    rowNumber <= lastRow;
    rowNumber++
  ) {
    const row = sheet.getRow(rowNumber);

    row.height = 23;

    for (
      let columnNumber = 1;
      columnNumber <= columnCount;
      columnNumber++
    ) {
      const cell = row.getCell(columnNumber);

      cell.font = {
        name: "Calibri",
        size: 11,

        color: {
          argb: COLORS.TEXT,
        },
      };

      cell.alignment = {
        vertical: "middle",
        horizontal: "left",
      };

      cell.fill = {
        type: "pattern",
        pattern: "solid",

        fgColor: {
          argb:
            rowNumber % 2 === 0
              ? COLORS.ENTRY_BACKGROUND
              : COLORS.ALTERNATE_BACKGROUND,
        },
      };

      cell.border = {
        bottom: {
          style: "hair",

          color: {
            argb: COLORS.BORDER,
          },
        },
      };
    }
  }

  sheet.autoFilter = {
    from: {
      row: 1,
      column: 1,
    },

    to: {
      row: lastRow,
      column: columnCount,
    },
  };
}

function addParticipantColumnNotes(
  sheet: ExcelJS.Worksheet
) {
  const notes: Record<string, string> = {
    participantRef:
      "A unique temporary reference, for example P001. Use the same reference in Sport Entries.",

    dateOfBirth:
      "Required. Enter a date in YYYY-MM-DD format.",

    nin:
      "Optional. Enter exactly 11 digits when supplied.",

    phone:
      "Optional. Enter the phone number without spaces or separators.",

    schoolCode:
      "Required. Select the exact registered school code.",

    admissionNumber:
      "Required. Enter the participant's school admission number.",

    yearAdmitted:
      "Required. Enter a valid four-digit year.",

    height:
      "Required. Enter height in centimetres, greater than 0 and no more than 250.",

    weight:
      "Required. Enter weight in kilograms, greater than 0 and no more than 300.",

    passportFilename:
      "Optional. Enter the exact image filename including its extension, for example P001.jpg.",
  };

  for (const [key, note] of Object.entries(notes)) {
    const column = sheet.getColumn(key);

    sheet.getCell(
      1,
      column.number
    ).note = note;
  }
}

function configureEntryView(
  sheet: ExcelJS.Worksheet,
  frozenColumns: number
) {
  sheet.views = [
    {
      state: "frozen",

      xSplit: frozenColumns,
      ySplit: 1,

      showGridLines: false,

      zoomScale: 90,
    },
  ];
}

function configureWorksheetTabs(
  workbook: ExcelJS.Workbook
) {
  const tabColors: Record<string, string> = {
    [TEMPLATE_SHEETS.INSTRUCTIONS]:
      "FF14532D",

    [TEMPLATE_SHEETS.PARTICIPANTS]:
      "FF16A34A",

    [TEMPLATE_SHEETS.SPORT_ENTRIES]:
      "FF16A34A",

    [TEMPLATE_SHEETS.SCHOOLS]:
      "FF2563EB",

    [TEMPLATE_SHEETS.SPORTS_EVENTS]:
      "FF2563EB",

    [TEMPLATE_SHEETS.SPORT_REQUIREMENTS]:
      "FFD97706",

    [TEMPLATE_SHEETS.REFERENCE_DATA]:
      "FF64748B",
  };

  workbook.eachSheet((sheet) => {
    const color = tabColors[sheet.name];

    if (color) {
      sheet.properties.tabColor = {
        argb: color,
      };
    }
  });
}

export function applyTemplateFormatting(
  workbook: ExcelJS.Workbook,
  reference: TemplateReferenceData
): void {
  const participants = workbook.getWorksheet(
    TEMPLATE_SHEETS.PARTICIPANTS
  );

  const sports = workbook.getWorksheet(
    TEMPLATE_SHEETS.SPORT_ENTRIES
  );

  if (!participants || !sports) {
    throw new Error(
      "Required registration worksheets are missing."
    );
  }

  const ranges =
    getTemplateEntryRanges(reference);

  applyTextColumnFormats(
    participants,
    PARTICIPANT_TEXT_COLUMNS
  );

  applyTextColumnFormats(
    sports,
    [
      "participantRef",
      "sportCode",
      "eventCode",
    ]
  );

  participants.getColumn(
    "yearAdmitted"
  ).numFmt = "0";

  participants.getColumn(
    "height"
  ).numFmt = "0.00";

  participants.getColumn(
    "weight"
  ).numFmt = "0.00";

  formatEntryRows(
    participants,
    ranges.participants.lastRow
  );

  formatEntryRows(
    sports,
    ranges.sports.lastRow
  );

  addParticipantColumnNotes(
    participants
  );

  configureEntryView(
    participants,
    3
  );

  configureEntryView(
    sports,
    1
  );

  configureWorksheetTabs(workbook);
}
