
import ExcelJS from "exceljs";

import { NIGERIAN_STATES } from "@/constants/states";

import type { School } from "@/features/schools/types/school.types";
import type { AdminProfile } from "@/types/auth.types";

import {
  IMPORT_COLUMNS,
  MAX_IMPORT_ROWS,
} from "../constants/import-columns";

function styleHeader(worksheet: ExcelJS.Worksheet) {
  const header = worksheet.getRow(1);

  header.height = 28;

  header.eachCell((cell) => {
    cell.font = {
      bold: true,
      color: { argb: "FFFFFFFF" },
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF00843D" },
    };

    cell.alignment = {
      vertical: "middle",
      horizontal: "center",
    };
  });

  worksheet.views = [
    { state: "frozen", ySplit: 1 },
  ];
}

export async function downloadRegistrationTemplate(
  schools: School[],
  admin: AdminProfile
) {
  const workbook = new ExcelJS.Workbook();

  workbook.creator = "NPCMS";
  workbook.created = new Date();

  const participants =
    workbook.addWorksheet("Participants");

  participants.columns = IMPORT_COLUMNS.map((column) => ({
    header: column.header,
    key: column.key,
    width: column.width,
    style: {
      numFmt: "@",
    },
  }));

  styleHeader(participants);

  participants.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: IMPORT_COLUMNS.length },
  };

  const allowedStates = NIGERIAN_STATES.filter(
    (state) =>
      admin.role !== "STATE_ADMIN" ||
      state.code === admin.stateId
  );

  const allowedSchools = schools.filter(
    (school) =>
      !school.deletedAt &&
      (
        admin.role !== "STATE_ADMIN" ||
        school.stateId === admin.stateId
      )
  );

  const schoolsSheet = workbook.addWorksheet("Schools");

  schoolsSheet.columns = [
    { header: "School Code", key: "code", width: 22 },
    { header: "School Name", key: "name", width: 40 },
    { header: "State Code", key: "state", width: 18 },
    { header: "LGA", key: "lga", width: 25 },
  ];

  allowedSchools.forEach((school) => {
    schoolsSheet.addRow({
      code: school.schoolCode,
      name: school.name,
      state: school.stateId,
      lga: school.lga,
    });
  });

  styleHeader(schoolsSheet);

  const statesSheet = workbook.addWorksheet("States");

  statesSheet.columns = [
    { header: "State Code", key: "code", width: 20 },
    { header: "State Name", key: "name", width: 35 },
  ];

  allowedStates.forEach((state) => {
    statesSheet.addRow({
      code: state.code,
      name: state.name,
    });
  });

  styleHeader(statesSheet);

  const instructions =
    workbook.addWorksheet("Instructions");

  instructions.columns = [
    { header: "Instructions", key: "text", width: 100 },
  ];

  [
    "Enter participant records in the Participants worksheet.",
    "Do not rename worksheet names or column headers.",
    "Enter dates of birth using YYYY-MM-DD.",
    "Gender: MALE or FEMALE.",
    "Use the state codes listed in the States worksheet.",
    "Use registered school codes from the Schools worksheet.",
    "School and state codes must belong to the same jurisdiction.",
    "Shirt sizes: XS, S, M, L, XL or XXL.",
    "Positions: GOALKEEPER, DEFENDER, MIDFIELDER or FORWARD.",
    "Height must be entered in centimetres.",
    "Weight must be entered in kilograms.",
    "Jersey numbers must be between 1 and 99.",
    "Admission numbers must be unique within each school.",
    "Do not use Excel formulas in participant records.",
    "Registration IDs are generated automatically.",
    "Imported participants require separate verification.",
    "Passport photographs and documents are uploaded separately.",
    `Maximum ${MAX_IMPORT_ROWS} participants per spreadsheet.`,
    "Development mode: use fictional participant information only.",
  ].forEach((text) => {
    instructions.addRow({ text });
  });

  styleHeader(instructions);

  const dropdowns: {
    key: string;
    values: string[];
  }[] = [
    {
      key: "gender",
      values: ["MALE", "FEMALE"],
    },
    {
      key: "shirtSize",
      values: ["XS", "S", "M", "L", "XL", "XXL"],
    },
    {
      key: "position",
      values: [
        "GOALKEEPER",
        "DEFENDER",
        "MIDFIELDER",
        "FORWARD",
      ],
    },
  ];

  dropdowns.forEach(({ key, values }) => {
    const column = IMPORT_COLUMNS.findIndex(
      (item) => item.key === key
    ) + 1;

    for (let row = 2; row <= MAX_IMPORT_ROWS + 1; row++) {
      participants.getCell(row, column).dataValidation = {
        type: "list",
        allowBlank: false,
        formulae: [`"${values.join(",")}"`],
        showErrorMessage: true,
        errorTitle: "Invalid value",
        error: "Select a value from the available options.",
      };
    }
  });

  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob(
    [new Uint8Array(buffer)],
    {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }
  );

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");

  anchor.href = url;

  anchor.download =
    admin.role === "STATE_ADMIN"
      ? `NPCMS_${admin.stateId}_Registration_Template.xlsx`
      : "NPCMS_National_Registration_Template.xlsx";

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
