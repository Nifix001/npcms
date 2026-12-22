import {
  PARTICIPANT_TEMPLATE_COLUMNS,
  SPORT_ENTRY_TEMPLATE_COLUMNS,
} from "./registration-template-columns";

export const CSV_SOURCE_NAME = "CSV";

export const CSV_PARTICIPANT_HEADERS =
  PARTICIPANT_TEMPLATE_COLUMNS.map(
    (column) => column.header
  );

export const CSV_SPORT_HEADERS =
  SPORT_ENTRY_TEMPLATE_COLUMNS
    .filter(
      (column) =>
        column.key !== "participantRef"
    )
    .map((column) => column.header);

export const CSV_REQUIRED_HEADERS = [
  ...CSV_PARTICIPANT_HEADERS,
  ...CSV_SPORT_HEADERS,
];

export const CSV_IMPORT_LIMITS = {
  MAX_ROWS: 10000,

  DELIMITER: ",",

  ENCODING: "UTF-8",
} as const;
