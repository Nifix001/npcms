import ExcelJS from "exceljs";

import {
  TEMPLATE_SHEETS,
  PARTICIPANT_TEMPLATE_COLUMNS,
  SPORT_ENTRY_TEMPLATE_COLUMNS,
} from "../constants/registration-template-columns";

import type {
  RegistrationTemplateColumn,
} from "../constants/registration-template-columns";

import {
  getScopedRegistrationFields,
  getDynamicAttributeColumns,
} from "../utils/template-registration-fields";

import type {
  TemplateReferenceData,
} from "../types/registration-template.types";

import {
  applyTemplateDataValidation,
} from "../utils/excel-data-validation";

import {
  applyTemplateFormatting,
} from "../utils/template-formatting";

import {
  IMPORT_PARSER_LIMITS,
} from "../constants/import-parser.constants";

const COLORS = {
  primary: "FF14532D",
  secondary: "FF166534",
  white: "FFFFFFFF",
  required: "FF14532D",
  optional: "FF475569",
  lightGreen: "FFF0FDF4",
  lightGray: "FFF8FAFC",
  border: "FFE2E8F0",
  text: "FF1E293B",
};

function configureSheet(
  sheet: ExcelJS.Worksheet
) {
  sheet.views = [
    {
      state: "frozen",
      ySplit: 1,
      showGridLines: false,
    },
  ];

  sheet.properties.defaultRowHeight = 22;
}

function styleHeader(
  sheet: ExcelJS.Worksheet,
  columns?: RegistrationTemplateColumn[]
) {
  const header = sheet.getRow(1);

  header.height = 34;

  header.eachCell((cell, index) => {
    const required =
      columns?.[index - 1]?.required ?? true;

    cell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: COLORS.white },
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb: required
          ? COLORS.required
          : COLORS.optional,
      },
    };

    cell.alignment = {
      vertical: "middle",
      horizontal: "left",
      wrapText: true,
    };

    cell.border = {
      bottom: {
        style: "thin",
        color: { argb: COLORS.border },
      },
    };
  });
}

function styleReferenceRows(
  sheet: ExcelJS.Worksheet
) {
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    row.eachCell((cell) => {
      cell.font = {
        name: "Calibri",
        size: 11,
        color: { argb: COLORS.text },
      };

      cell.alignment = {
        vertical: "middle",
        wrapText: true,
      };

      if (rowNumber % 2 === 0) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: {
            argb: COLORS.lightGray,
          },
        };
      }
    });
  });
}

function setEntryColumns(
  sheet: ExcelJS.Worksheet,
  columns: RegistrationTemplateColumn[]
) {
  sheet.columns = columns.map((column) => ({
    key: column.key,
    header: column.header,
    width: column.width,
    style: column.format
      ? { numFmt: column.format }
      : {},
  }));

  configureSheet(sheet);
  styleHeader(sheet, columns);
}

function createInstructionsSheet(
  workbook: ExcelJS.Workbook,
  reference: TemplateReferenceData
) {
  const sheet = workbook.addWorksheet(
    TEMPLATE_SHEETS.INSTRUCTIONS
  );

  sheet.columns = [
    { key: "field", width: 30 },
    { key: "value", width: 100 },
  ];

  sheet.mergeCells("A1:B1");

  const title = sheet.getCell("A1");

  title.value =
    "NATIONAL PRINCIPAL CUP MANAGEMENT SYSTEM";

  title.font = {
    size: 18,
    bold: true,
    color: { argb: COLORS.white },
  };

  title.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: COLORS.primary },
  };

  title.alignment = {
    vertical: "middle",
    horizontal: "center",
  };

  sheet.getRow(1).height = 42;

  sheet.mergeCells("A2:B2");

  sheet.getCell("A2").value =
    "Bulk Participant Registration Template";

  sheet.getCell("A2").font = {
    size: 14,
    bold: true,
    color: { argb: COLORS.primary },
  };

  sheet.getRow(2).height = 28;

  sheet.addRow([]);

  sheet.addRows([
    ["Template Version", reference.templateVersion],
    ["Championship", reference.edition.label],
    ["Edition ID", reference.edition.id],
    ["Year", reference.edition.year],
    ["State", reference.state.label],
    ["State Code", reference.state.code],
    ["State ID", reference.state.id],
    ["Generated At", reference.generatedAt],
    [
      "Maximum Participants",
      reference.limits.maxParticipants,
    ],
    [
      "Maximum Import File Size (MB)",
      reference.limits.maxFileSize / (1024 * 1024),
    ],
  ]);

  sheet.addRow([]);

  const instructionHeader = sheet.addRow([
    "REGISTRATION INSTRUCTIONS",
    "DESCRIPTION",
  ]);

  instructionHeader.eachCell((cell) => {
    cell.font = {
      bold: true,
      color: { argb: COLORS.white },
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: COLORS.secondary },
    };
  });

  const instructions = [
    [
      "1. Participants",
      "Enter one participant per row. Do not duplicate a participant because they compete in multiple sports.",
    ],
    [
      "2. Participant Reference",
      "Assign a unique temporary reference such as P001 or P002. This is not an official registration ID.",
    ],
    [
      "3. Required Fields",
      "Green headers indicate required fields. Gray headers indicate optional or conditionally required fields.",
    ],
    [
      "4. Date of Birth",
      "Enter dates using YYYY-MM-DD, for example 2010-05-20.",
    ],
    [
      "5. Schools",
      "Use the exact school code from the Schools worksheet.",
    ],
    [
      "6. Sport Entries",
      "Add at least one sport entry per participant using the same participant reference.",
    ],
    [
      "7. Event Codes",
      "Use the event code belonging to the selected sport where an event is applicable.",
    ],
    [
      "8. Sport Requirements",
      "Review the configurable requirements for each selected sport and event.",
    ],
    [
      "9. Passport Filename",
      "Enter the exact image filename including its extension, for example P001.jpg.",
    ],
    [
      "10. NIN",
      "NIN is optional. When supplied, it must contain exactly 11 digits.",
    ],
    [
      "11. Reference Worksheets",
      "Do not modify the school, sport, event or reference data worksheets.",
    ],
    [
      "12. File Structure",
      "Do not rename worksheets or column headers. Do not insert additional header rows.",
    ],
    [
      "13. Registration",
      "Official registration IDs are generated by the system after successful registration.",
    ],
    [
      "14. Validation",
      "All records will be validated against the current database before registration.",
    ],
    [
      "15. Documents and Biometrics",
      "Passport photographs, signed forms and biometric enrolment are handled separately.",
    ],
    [
      "16. Data Protection",
      "Store the completed workbook securely. Do not share participant information with unauthorized persons.",
    ],
    [
      "17. Multiple Sports",
      "A participant can appear in multiple Sport Entries rows. Use the same Participant Reference for every sporting entry.",
    ],
    [
      "18. Unique References",
      "Each Participant Reference must be unique in the Participants worksheet.",
    ],
    [
      "19. Unique Passport Filenames",
      "Do not assign the same passport filename to different participants. Filename matching is case-insensitive.",
    ],
    [
      "20. Supported Photographs",
      "Use JPG, JPEG, PNG or WEBP filenames. Do not include folder paths.",
    ],
    [
      "21. Sport Attributes",
      "Complete only the attributes applicable to the selected sport and event. Refer to the Sport Requirements worksheet.",
    ],
    [
      "22. Blank Rows",
      "Leave unused registration rows completely empty. Do not enter placeholder participant records.",
    ],
    [
      "23. Current Reference Data",
      "Schools, sports and events may change after this workbook is downloaded. All references will be checked again during import.",
    ],
    [
      "24. Photograph Upload",
      "Photographs are uploaded separately after successful registration. Multiple files and folder selection will be supported without requiring ZIP compression.",
    ],
  ];

  for (const instruction of instructions) {
    const row = sheet.addRow(instruction);

    row.height = 38;

    row.eachCell((cell) => {
      cell.alignment = {
        vertical: "middle",
        wrapText: true,
      };
    });

    row.getCell(1).font = { bold: true };
  }

  sheet.views = [{ showGridLines: false }];
}

function createParticipantsSheet(
  workbook: ExcelJS.Workbook
) {
  const sheet = workbook.addWorksheet(
    TEMPLATE_SHEETS.PARTICIPANTS
  );

  setEntryColumns(
    sheet,
    PARTICIPANT_TEMPLATE_COLUMNS
  );

  sheet.getCell("A1").note =
    "Unique temporary participant reference.";

  sheet.getColumn("dateOfBirth").eachCell(
    (cell, rowNumber) => {
      if (rowNumber > 1) {
        cell.numFmt = "@";
      }
    }
  );

  sheet.getCell(
    1,
    sheet.getColumn("passportFilename").number
  ).note =
    "Exact passport image filename including extension.";

  return sheet;
}

function createSchoolsSheet(
  workbook: ExcelJS.Workbook,
  reference: TemplateReferenceData
) {
  const sheet = workbook.addWorksheet(
    TEMPLATE_SHEETS.SCHOOLS
  );

  sheet.columns = [
    {
      header: "School Code",
      key: "code",
      width: 26,
      style: { numFmt: "@" },
    },
    {
      header: "School Name",
      key: "name",
      width: 55,
    },
    {
      header: "LGA",
      key: "lga",
      width: 30,
    },
    {
      header: "State",
      key: "state",
      width: 24,
    },
  ];

  for (const school of reference.schools) {
    sheet.addRow({
      code: school.code,
      name: school.name,
      lga: school.lga,
      state: reference.state.label,
    });
  }

  configureSheet(sheet);
  styleHeader(sheet);
  styleReferenceRows(sheet);

  sheet.autoFilter = "A1:D1";

  return sheet;
}

function createSportsEventsSheet(
  workbook: ExcelJS.Workbook,
  reference: TemplateReferenceData
) {
  const sheet = workbook.addWorksheet(
    TEMPLATE_SHEETS.SPORTS_EVENTS
  );

  sheet.columns = [
    { header: "Sport Code", key: "sportCode", width: 24 },
    { header: "Sport Name", key: "sportName", width: 28 },
    { header: "Format", key: "format", width: 18 },
    { header: "Event Code", key: "eventCode", width: 25 },
    { header: "Event Name", key: "eventName", width: 38 },
    { header: "Discipline", key: "discipline", width: 25 },
    { header: "Age Category", key: "ageCategory", width: 20 },
    { header: "Gender Category", key: "genderCategory", width: 22 },
  ];

  for (const sport of reference.sports) {
    const events = reference.events.filter(
      (event) => event.sportId === sport.id
    );

    if (events.length === 0) {
      sheet.addRow({
        sportCode: sport.code,
        sportName: sport.name,
        format: sport.format,
      });

      continue;
    }

    for (const event of events) {
      sheet.addRow({
        sportCode: sport.code,
        sportName: sport.name,
        format: sport.format,
        eventCode: event.code,
        eventName: event.name,
        discipline: event.discipline ?? "",
        ageCategory: event.ageCategory ?? "",
        genderCategory: event.genderCategory,
      });
    }
  }

  configureSheet(sheet);
  styleHeader(sheet);
  styleReferenceRows(sheet);

  sheet.autoFilter = "A1:H1";
}

function createSportRequirementsSheet(
  workbook: ExcelJS.Workbook,
  fields: ReturnType<
    typeof getScopedRegistrationFields
  >
) {
  const sheet = workbook.addWorksheet(
    TEMPLATE_SHEETS.SPORT_REQUIREMENTS
  );

  sheet.columns = [
    { header: "Scope", key: "scope", width: 16 },
    { header: "Sport Code", key: "sportCode", width: 24 },
    { header: "Event Code", key: "eventCode", width: 24 },
    { header: "Field Key", key: "fieldKey", width: 28 },
    { header: "Field Label", key: "label", width: 32 },
    { header: "Data Type", key: "type", width: 18 },
    { header: "Required", key: "required", width: 16 },
    { header: "Allowed Options", key: "options", width: 60 },
    { header: "Excel Column", key: "excelColumn", width: 36 },
  ];

  for (const field of fields) {
    sheet.addRow({
      scope: field.scope,
      sportCode: field.sportCode,
      eventCode: field.eventCode ?? "",
      fieldKey: field.key,
      label: field.label,
      type: field.type,
      required: field.required ? "YES" : "NO",
      options: field.options?.join(", ") ?? "",
      excelColumn: `Attribute: ${field.key}`,
    });
  }

  configureSheet(sheet);
  styleHeader(sheet);
  styleReferenceRows(sheet);

  sheet.autoFilter = "A1:I1";
}

function createSportEntriesSheet(
  workbook: ExcelJS.Workbook,
  fields: ReturnType<
    typeof getScopedRegistrationFields
  >
) {
  const sheet = workbook.addWorksheet(
    TEMPLATE_SHEETS.SPORT_ENTRIES
  );

  const dynamicColumns =
    getDynamicAttributeColumns(fields);

  const columns: RegistrationTemplateColumn[] = [
    ...SPORT_ENTRY_TEMPLATE_COLUMNS,

    ...dynamicColumns.map((column) => ({
      key: column.key,
      header: column.header,
      width: Math.min(
        50,
        Math.max(25, column.header.length + 4)
      ),
      required: false,
      format: "@",
    })),
  ];

if (
  columns.length >
  IMPORT_PARSER_LIMITS.MAX_COLUMNS_PER_SHEET
) {
  throw new Error(
    "The configured sporting requirements exceed the supported registration template column limit."
  );
}

  setEntryColumns(sheet, columns);

  for (const column of dynamicColumns) {
    const cell = sheet.getCell(
      1,
      sheet.getColumn(column.key).number
    );

    cell.note = [
      column.label,
      "",
      "See Sport Requirements for applicable sports,",
      "events, required values and allowed options.",
    ].join("\n");
  }

  return sheet;
}

function createReferenceDataSheet(
  workbook: ExcelJS.Workbook,
  reference: TemplateReferenceData
) {
  const sheet = workbook.addWorksheet(
    TEMPLATE_SHEETS.REFERENCE_DATA
  );

  sheet.columns = [
    { header: "Gender", key: "gender", width: 20 },
    { header: "Shirt Size", key: "shirtSize", width: 20 },
    { header: "Sport Code", key: "sportCode", width: 26 },
    { header: "Event Code", key: "eventCode", width: 26 },
    { header: "Boolean", key: "boolean", width: 20 },
  ];

  const eventCodes = Array.from(
    new Set(
      reference.events.map((event) => event.code)
    )
  );

  const total = Math.max(
    reference.referenceValues.genders.length,
    reference.referenceValues.shirtSizes.length,
    reference.sports.length,
    eventCodes.length,
    2
  );

  for (let index = 0; index < total; index++) {
    sheet.addRow({
      gender:
        reference.referenceValues.genders[index] ?? "",

      shirtSize:
        reference.referenceValues.shirtSizes[index] ?? "",

      sportCode:
        reference.sports[index]?.code ?? "",

      eventCode:
        eventCodes[index] ?? "",

      boolean:
        ["TRUE", "FALSE"][index] ?? "",
    });
  }

  configureSheet(sheet);
  styleHeader(sheet);
  styleReferenceRows(sheet);
}


export async function generateRegistrationWorkbook(
  reference: TemplateReferenceData
): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook();

  workbook.creator =
    "National Principal Cup Management System";

  workbook.title =
    `${reference.edition.label} Registration Template`;

  workbook.subject =
    `${reference.state.label} Bulk Registration`;

  workbook.created = new Date();

  workbook.modified = new Date();

  const fields =
    getScopedRegistrationFields(reference);

  // 1. Create all workbook worksheets.

  createInstructionsSheet(
    workbook,
    reference
  );

  createParticipantsSheet(workbook);

  createSportEntriesSheet(
    workbook,
    fields
  );

  createSchoolsSheet(
    workbook,
    reference
  );

  createSportsEventsSheet(
    workbook,
    reference
  );

  createSportRequirementsSheet(
    workbook,
    fields
  );

  createReferenceDataSheet(
    workbook,
    reference
  );

  // 2. Apply advanced worksheet formatting.

  applyTemplateFormatting(
    workbook,
    reference
  );

  // 3. Create named ranges and data validation.

  applyTemplateDataValidation(
    workbook,
    reference,
    fields
  );

  return workbook;
}


export async function downloadRegistrationTemplate(
  reference: TemplateReferenceData
): Promise<void> {
  const workbook =
    await generateRegistrationWorkbook(reference);

  const buffer =
    await workbook.xlsx.writeBuffer();

  const bytes = new Uint8Array(buffer);

  const blob = new Blob(
    [bytes],
    {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }
  );

  const safeStateCode = reference.state.code.replace(
    /[^A-Za-z0-9_-]/g,
    "_"
  );

  const fileName = [
    "NPCMS",
    reference.edition.year,
    safeStateCode,
    "Registration_Template",
  ].join("_") + ".xlsx";

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;

  document.body.appendChild(link);

  link.click();
  link.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
