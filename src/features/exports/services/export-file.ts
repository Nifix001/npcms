import ExcelJS from "exceljs";

import type {
  ExportCell,
  ExportColumn,
  ExportFormat,
  ExportRow,
} from "../types/export.types";

function sanitizeCell(value: ExportCell): ExportCell {
  if (typeof value !== "string") {
    return value;
  }

  // Prevent spreadsheet formula injection.
  if (/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(value)) {
    return `'${value}`;
  }

  return value;
}

function downloadBlob(
  blob: Blob,
  fileName: string
): void {
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = fileName;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

async function generateExcel(
  rows: ExportRow[],
  columns: ExportColumn[],
  fileName: string
): Promise<void> {
  const workbook = new ExcelJS.Workbook();

  workbook.creator = "NPCMS";
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet("Records", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  worksheet.columns = columns.map((column) => ({
    header: column.label,
    key: column.key,
    width: column.width,
  }));

  rows.forEach((row) => {
    worksheet.addRow(
      columns.map((column) =>
        sanitizeCell(row[column.key] ?? "")
      )
    );
  });

  const header = worksheet.getRow(1);

  header.height = 30;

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
      horizontal: "left",
    };
  });

  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: {
      row: rows.length + 1,
      column: columns.length,
    },
  };

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    row.height = 23;

    row.eachCell((cell) => {
      cell.alignment = {
        vertical: "middle",
      };

      if (rowNumber % 2 === 0) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF0FDF4" },
        };
      }
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  downloadBlob(blob, fileName);
}

function generateCsv(
  rows: ExportRow[],
  columns: ExportColumn[],
  fileName: string
): void {
  const escapeCsvValue = (value: ExportCell): string => {
    const text = String(value ?? "");

    return /[",\r\n]/.test(text)
      ? `"${text.replace(/"/g, '""')}"`
      : text;
  };

  const csv = [
    columns.map((column) => escapeCsvValue(column.label)).join(","),
    ...rows.map((row) =>
      columns
        .map((column) =>
          escapeCsvValue(sanitizeCell(row[column.key] ?? ""))
        )
        .join(",")
    ),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  downloadBlob(blob, fileName);
}

export async function generateExportFile(
  rows: ExportRow[],
  columns: ExportColumn[],
  format: ExportFormat,
  fileName: string
): Promise<void> {
  if (!rows.length) {
    throw new Error("No records available for export.");
  }

  if (!columns.length) {
    throw new Error("Select at least one export column.");
  }

  if (format === "XLSX") {
    await generateExcel(rows, columns, fileName);
    return;
  }

  if (format === "CSV") {
    generateCsv(rows, columns, fileName);
    return;
  }

  throw new Error("Unsupported export format.");
}