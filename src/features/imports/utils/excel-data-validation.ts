import type ExcelJS from "exceljs";

import {
  TEMPLATE_SHEETS,
} from "../constants/registration-template-columns";

import {
  TEMPLATE_VALIDATION_NAMES,
  TEMPLATE_VALIDATION_LIMITS,
} from "../constants/template-validation.constants";

import {
  getDynamicAttributeColumns,
} from "./template-registration-fields";

import type {
  ScopedRegistrationField,
  DynamicAttributeColumn,
} from "./template-registration-fields";

import type {
  TemplateReferenceData,
} from "../types/registration-template.types";

interface ValidationRange {
  firstRow: number;
  lastRow: number;
}

interface DropdownOptions {
  title: string;
  message: string;
  allowBlank?: boolean;
}

function getWorksheet(
  workbook: ExcelJS.Workbook,
  name: string
): ExcelJS.Worksheet {
  const sheet = workbook.getWorksheet(name);

  if (!sheet) {
    throw new Error(
      `Required template worksheet is missing: ${name}.`
    );
  }

  return sheet;
}

function getColumnNumber(
  sheet: ExcelJS.Worksheet,
  key: string
): number {
  const column = sheet.getColumn(key);

  if (!column?.number) {
    throw new Error(
      `Template column not found: ${key}.`
    );
  }

  return column.number;
}

function uniqueValues(
  values: readonly string[]
): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => value.trim())
        .filter(Boolean)
    )
  );
}

function createNamedRange(
  workbook: ExcelJS.Workbook,
  sheet: ExcelJS.Worksheet,
  name: string,
  columnNumber: number,
  values: readonly string[]
): string | null {
  const items = uniqueValues(values);

  if (items.length === 0) {
    return null;
  }

  if (
    columnNumber >
    TEMPLATE_VALIDATION_LIMITS.MAX_EXCEL_COLUMNS
  ) {
    throw new Error(
      "Excel reference data column limit exceeded."
    );
  }

  const column = sheet.getColumn(columnNumber);

  column.width = 28;
  column.numFmt = "@";

  sheet.getCell(1, columnNumber).value = name;

  items.forEach((value, index) => {
    sheet.getCell(
      index + 2,
      columnNumber
    ).value = value;
  });

  const letter = column.letter;

  const escapedSheetName =
    sheet.name.replace(/'/g, "''");

  const address =
    `'${escapedSheetName}'!` +
    `$${letter}$2:$${letter}$${items.length + 1}`;

  workbook.definedNames.add(
    address,
    name
  );

  return name;
}

function applyColumnValidation(
  sheet: ExcelJS.Worksheet,
  columnKey: string,
  range: ValidationRange,
  validation: ExcelJS.DataValidation
) {
  const columnNumber =
    getColumnNumber(sheet, columnKey);

  for (
    let row = range.firstRow;
    row <= range.lastRow;
    row++
  ) {
    sheet.getCell(
      row,
      columnNumber
    ).dataValidation = {
      ...validation,
    };
  }
}

function applyDropdown(
  sheet: ExcelJS.Worksheet,
  columnKey: string,
  range: ValidationRange,
  namedRange: string | null,
  options: DropdownOptions
) {
  if (!namedRange) return;

  applyColumnValidation(
    sheet,
    columnKey,
    range,
    {
      type: "list",

      allowBlank:
        options.allowBlank ?? true,

      formulae: [
        namedRange,
      ],

      showErrorMessage: true,
      errorStyle: "stop",

      errorTitle: "Invalid selection",

      error:
        "Select a value from the available dropdown list.",

      showInputMessage: true,

      promptTitle: options.title,

      prompt: options.message,
    }
  );
}

function applyAdmissionYearValidation(
  sheet: ExcelJS.Worksheet,
  range: ValidationRange
) {
  applyColumnValidation(
    sheet,
    "yearAdmitted",
    range,
    {
      type: "whole",
      operator: "between",

      formulae: [
        TEMPLATE_VALIDATION_LIMITS.MIN_ADMISSION_YEAR,
        new Date().getFullYear(),
      ],

      allowBlank: true,

      showErrorMessage: true,
      errorStyle: "stop",

      errorTitle: "Invalid admission year",

      error:
        "Enter a valid four-digit admission year.",
    }
  );
}

function applyPositiveMeasurementValidation(
  sheet: ExcelJS.Worksheet,
  columnKey: string,
  range: ValidationRange,
  maximum: number,
  label: string
) {
  const column = sheet.getColumn(columnKey);

  for (
    let row = range.firstRow;
    row <= range.lastRow;
    row++
  ) {
    const cell = sheet.getCell(
      row,
      column.number
    );

    const address =
      `${column.letter}${row}`;

    cell.dataValidation = {
      type: "custom",

      formulae: [
        `AND(ISNUMBER(${address}),${address}>0,${address}<=${maximum})`,
      ],

      allowBlank: true,

      showErrorMessage: true,
      errorStyle: "stop",

      errorTitle: `Invalid ${label}`,

      error:
        `Enter a number greater than zero and no more than ${maximum}.`,
    };
  }
}

function getSharedSelectOptions(
  column: DynamicAttributeColumn
): string[] | null {
  if (
    column.definitions.length === 0 ||
    !column.definitions.every(
      (field) => field.type === "select"
    )
  ) {
    return null;
  }

  const firstOptions = uniqueValues(
    column.definitions[0].options ?? []
  );

  if (firstOptions.length === 0) {
    return null;
  }

  const expected = JSON.stringify(
    [...firstOptions].sort()
  );

  const definitionsAgree =
    column.definitions.every((field) => {
      const options = uniqueValues(
        field.options ?? []
      );

      return (
        JSON.stringify(options.sort()) ===
        expected
      );
    });

  return definitionsAgree
    ? firstOptions
    : null;
}

function applyDynamicAttributeValidation(
  workbook: ExcelJS.Workbook,
  sportSheet: ExcelJS.Worksheet,
  referenceSheet: ExcelJS.Worksheet,
  fields: ScopedRegistrationField[],
  range: ValidationRange,
  booleanRange: string | null
) {
  const columns =
    getDynamicAttributeColumns(fields);

  // A-E are the existing reference columns.
  // F-K are reserved for standard named ranges.
  let nextReferenceColumn = 12;

  columns.forEach((column, index) => {
    const definitions = column.definitions;

    const allBoolean =
      definitions.length > 0 &&
      definitions.every(
        (field) => field.type === "boolean"
      );

    if (allBoolean) {
      applyDropdown(
        sportSheet,
        column.key,
        range,
        booleanRange,
        {
          title: "Boolean value",
          message: "Select TRUE or FALSE.",
        }
      );

      return;
    }

    const options =
      getSharedSelectOptions(column);

    if (options) {
      const namedRange = createNamedRange(
        workbook,
        referenceSheet,
        `NPCMS_Attribute_${index + 1}`,
        nextReferenceColumn++,
        options
      );

      applyDropdown(
        sportSheet,
        column.key,
        range,
        namedRange,
        {
          title: "Sport attribute",
          message:
            "Select an available option.",
        }
      );
    }
  });
}

export function getTemplateEntryRanges(
  reference: TemplateReferenceData
) {
  const maxParticipants =
    reference.limits.maxParticipants;

  if (
    !Number.isSafeInteger(maxParticipants) ||
    maxParticipants < 1 ||
    maxParticipants >=
      TEMPLATE_VALIDATION_LIMITS.MAX_EXCEL_ROWS
  ) {
    throw new Error(
      "Invalid participant template row limit."
    );
  }

  const sportRows = Math.min(
    maxParticipants *
      TEMPLATE_VALIDATION_LIMITS
        .SPORT_ROWS_PER_PARTICIPANT,

    TEMPLATE_VALIDATION_LIMITS
      .MAX_PREPARED_SPORT_ROWS
  );

  return {
    participants: {
      firstRow: 2,
      lastRow: maxParticipants + 1,
    },

    sports: {
      firstRow: 2,
      lastRow: sportRows + 1,
    },
  };
}

export function applyTemplateDataValidation(
  workbook: ExcelJS.Workbook,
  reference: TemplateReferenceData,
  fields: ScopedRegistrationField[]
): void {
  const participants = getWorksheet(
    workbook,
    TEMPLATE_SHEETS.PARTICIPANTS
  );

  const sportEntries = getWorksheet(
    workbook,
    TEMPLATE_SHEETS.SPORT_ENTRIES
  );

  const referenceSheet = getWorksheet(
    workbook,
    TEMPLATE_SHEETS.REFERENCE_DATA
  );

  const ranges =
    getTemplateEntryRanges(reference);

  const genderRange = createNamedRange(
    workbook,
    referenceSheet,
    TEMPLATE_VALIDATION_NAMES.GENDERS,
    6,
    reference.referenceValues.genders
  );

  const shirtSizeRange = createNamedRange(
    workbook,
    referenceSheet,
    TEMPLATE_VALIDATION_NAMES.SHIRT_SIZES,
    7,
    reference.referenceValues.shirtSizes
  );

  const schoolRange = createNamedRange(
    workbook,
    referenceSheet,
    TEMPLATE_VALIDATION_NAMES.SCHOOL_CODES,
    8,
    reference.schools.map(
      (school) => school.code
    )
  );

  const sportRange = createNamedRange(
    workbook,
    referenceSheet,
    TEMPLATE_VALIDATION_NAMES.SPORT_CODES,
    9,
    reference.sports.map(
      (sport) => sport.code
    )
  );

  const eventRange = createNamedRange(
    workbook,
    referenceSheet,
    TEMPLATE_VALIDATION_NAMES.EVENT_CODES,
    10,
    reference.events.map(
      (event) => event.code
    )
  );

  const booleanRange = createNamedRange(
    workbook,
    referenceSheet,
    TEMPLATE_VALIDATION_NAMES.BOOLEAN_VALUES,
    11,
    ["TRUE", "FALSE"]
  );

  applyDropdown(
    participants,
    "gender",
    ranges.participants,
    genderRange,
    {
      title: "Gender",
      message: "Select the participant's gender.",
    }
  );

  applyDropdown(
    participants,
    "shirtSize",
    ranges.participants,
    shirtSizeRange,
    {
      title: "Shirt size",
      message: "Select the appropriate shirt size.",
    }
  );

  applyDropdown(
    participants,
    "schoolCode",
    ranges.participants,
    schoolRange,
    {
      title: "Registered school",
      message:
        "Select a registered school in the selected state.",
    }
  );

  applyDropdown(
    sportEntries,
    "sportCode",
    ranges.sports,
    sportRange,
    {
      title: "Sport",
      message: "Select an active sport.",
    }
  );

  applyDropdown(
    sportEntries,
    "eventCode",
    ranges.sports,
    eventRange,
    {
      title: "Championship event",
      message:
        "Select an event belonging to the selected sport.",
    }
  );

  applyAdmissionYearValidation(
    participants,
    ranges.participants
  );

  applyPositiveMeasurementValidation(
    participants,
    "height",
    ranges.participants,
    TEMPLATE_VALIDATION_LIMITS.MAX_HEIGHT_CM,
    "height"
  );

  applyPositiveMeasurementValidation(
    participants,
    "weight",
    ranges.participants,
    TEMPLATE_VALIDATION_LIMITS.MAX_WEIGHT_KG,
    "weight"
  );

  applyDynamicAttributeValidation(
    workbook,
    sportEntries,
    referenceSheet,
    fields,
    ranges.sports,
    booleanRange
  );

  // Hide the auxiliary named-range columns.
  for (
    let column = 6;
    column <= referenceSheet.columnCount;
    column++
  ) {
    referenceSheet.getColumn(column).hidden = true;
  }
}
