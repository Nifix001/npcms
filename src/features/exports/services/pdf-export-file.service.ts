import "server-only";

import PdfPrinter from "pdfmake";

import type {
  Content,
  TableCell,
  TDocumentDefinitions,
} from "pdfmake/interfaces";

import {
  PDF_EXPORT_BRANDING,
  PDF_EXPORT_LIMITS,
} from "../constants/pdf-export.constants";

import {
  BulkManagementError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  PdfReportDataset,
  PdfReportTable,
  PdfPageOrientation,
  GeneratedPdfExport,
} from "../types/pdf-export.types";

const branding = PDF_EXPORT_BRANDING;

const printer = new PdfPrinter({
  Helvetica: {
    normal: "Helvetica",

    bold: "Helvetica-Bold",

    italics: "Helvetica-Oblique",

    bolditalics: "Helvetica-BoldOblique",
  },
});

function safeText(
  value: string | number
): string {
  return String(value)
    .replace(
      /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,
      ""
    );
}

function formatGeneratedDate(
  date: string
): string {
  return new Intl.DateTimeFormat(
    "en-NG",
    {
      dateStyle: "medium",

      timeStyle: "short",

      timeZone: "Africa/Lagos",
    }
  ).format(new Date(date)) + " WAT";
}

function validateDataset(
  dataset: PdfReportDataset
) {
  const totalRows = dataset.tables.reduce(
    (total, table) =>
      total + table.rows.length,
    0
  );

  if (
    totalRows >
    PDF_EXPORT_LIMITS.MAX_ROWS
  ) {
    throw new BulkManagementError(
      "This PDF contains too many records. Narrow your filters or use Excel.",
      "VALIDATION_ERROR"
    );
  }

  for (const table of dataset.tables) {
    if (
      table.headers.length === 0 ||
      table.headers.length >
        PDF_EXPORT_LIMITS.MAX_COLUMNS
    ) {
      throw new BulkManagementError(
        "Unsupported PDF table structure.",
        "VALIDATION_ERROR"
      );
    }

    if (
      table.rows.some(
        (row) =>
          row.length !== table.headers.length
      )
    ) {
      throw new BulkManagementError(
        "Invalid report table structure.",
        "INTERNAL_ERROR"
      );
    }
  }
}

function createMetrics(
  dataset: PdfReportDataset
): Content[] {
  if (dataset.metrics.length === 0) {
    return [];
  }

  return [
    {
      text: "Report Summary",

      style: "sectionHeading",

      margin: [0, 12, 0, 8],
    },

    {
      table: {
        widths: ["*", "*"],

        body: dataset.metrics.map(
          (metric) => [
            {
              text: safeText(metric.label),

              bold: true,

              color: branding.TEXT_COLOR,
            },
            {
              text: safeText(metric.value),

              alignment: "right",
            },
          ]
        ),
      },

      layout: {
        hLineWidth: () => 0.5,

        vLineWidth: () => 0,

        hLineColor: () =>
          branding.BORDER_COLOR,

        paddingTop: () => 6,

        paddingBottom: () => 6,

        paddingLeft: () => 8,

        paddingRight: () => 8,

        fillColor: (rowIndex: number) =>
          rowIndex % 2 === 0
            ? branding.ALTERNATE_ROW_COLOR
            : null,
      },
    },
  ];
}

function createReportTable(
  table: PdfReportTable
): Content[] {
  const columnCount =
    table.headers.length;

  const fontSize =
    columnCount > 12
      ? 6
      : columnCount > 8
        ? 7
        : 8;

  const headers: TableCell[] =
    table.headers.map((header) => ({
      text: safeText(header),

      bold: true,

      color: "#FFFFFF",

      fillColor: branding.PRIMARY_COLOR,

      fontSize,

      margin: [0, 3, 0, 3],
    }));

  const rows: TableCell[][] =
    table.rows.map((row) =>
      row.map((value) => ({
        text: safeText(value),

        fontSize,

        alignment:
          typeof value === "number"
            ? "right"
            : "left",
      }))
    );

  if (rows.length === 0) {
    rows.push([
      {
        text: "No matching records.",

        colSpan: columnCount,

        alignment: "center",

        color: branding.MUTED_COLOR,

        margin: [0, 8, 0, 8],
      },

      ...Array.from(
        {
          length: columnCount - 1,
        },
        () => ({ text: "" })
      ),
    ]);
  }

  return [
    {
      text: table.title,

      style: "sectionHeading",

      margin: [0, 18, 0, 8],
    },

    {
      table: {
        headerRows: 1,

        widths: table.headers.map(
          () => "*"
        ),

        body: [
          headers,
          ...rows,
        ],

        keepWithHeaderRows: 1,
      },

      layout: {
        hLineWidth: () => 0.4,

        vLineWidth: () => 0.4,

        hLineColor: () =>
          branding.BORDER_COLOR,

        vLineColor: () =>
          branding.BORDER_COLOR,

        paddingTop: () => 4,

        paddingBottom: () => 4,

        paddingLeft: () => 3,

        paddingRight: () => 3,

        fillColor: (rowIndex: number) =>
          rowIndex > 0 &&
          rowIndex % 2 === 0
            ? branding.ALTERNATE_ROW_COLOR
            : null,
      },
    },
  ];
}

export async function generatePdfExport(
  dataset: PdfReportDataset,

  orientation: PdfPageOrientation,

  reportType: string
): Promise<GeneratedPdfExport> {
  validateDataset(dataset);

  const content: Content[] = [
    {
      text: dataset.reportName,

      style: "reportTitle",
    },

    {
      text: [
        {
          text: "Championship: ",

          bold: true,
        },

        safeText(dataset.editionName),
      ],

      margin: [0, 8, 0, 4],
    },

    {
      text: [
        {
          text: "State Scope: ",

          bold: true,
        },

        safeText(dataset.stateName),
      ],

      margin: [0, 0, 0, 4],
    },

    {
      text:
        `Generated: ${
          formatGeneratedDate(
            dataset.generatedAt
          )
        }`,

      color: branding.MUTED_COLOR,

      fontSize: 9,
    },

    ...createMetrics(dataset),
  ];

  for (const table of dataset.tables) {
    content.push(
      ...createReportTable(table)
    );
  }

  if (dataset.notes.length > 0) {
    content.push({
      text: "Report Notes",

      style: "sectionHeading",

      margin: [0, 18, 0, 6],
    });

    content.push({
      ul: dataset.notes.map(safeText),

      fontSize: 8,

      color: branding.MUTED_COLOR,
    });
  }

  const definition: TDocumentDefinitions = {
    pageSize: "A4",

    pageOrientation: orientation,

    pageMargins: [30, 65, 30, 45],

    defaultStyle: {
      font: "Helvetica",

      fontSize: 9,

      color: branding.TEXT_COLOR,
    },

    info: {
      title: dataset.reportName,

      author: branding.ORGANIZATION,

      subject:
        "Championship Administrative Report",

      creator: branding.SHORT_NAME,
    },

    header: {
      margin: [30, 18, 30, 0],

      stack: [
        {
          columns: [
            {
              text: branding.SHORT_NAME,

              fontSize: 18,

              bold: true,

              color: branding.PRIMARY_COLOR,

              width: "auto",
            },

            {
              text: branding.ORGANIZATION,

              alignment: "right",

              fontSize: 9,

              color: branding.MUTED_COLOR,
            },
          ],
        },

        {
          canvas: [
            {
              type: "line",

              x1: 0,

              y1: 8,

              x2: 500,

              y2: 8,

              lineWidth: 1.5,

              lineColor:
                branding.PRIMARY_COLOR,
            },
          ],
        },
      ],
    },

    footer: (
      currentPage,
      pageCount
    ) => ({
      margin: [30, 10, 30, 0],

      columns: [
        {
          text:
            branding.CONFIDENTIALITY_NOTICE,

          fontSize: 7,

          color: branding.MUTED_COLOR,
        },

        {
          text:
            `Page ${currentPage} of ${pageCount}`,

          alignment: "right",

          fontSize: 8,
        },
      ],
    }),

    styles: {
      reportTitle: {
        fontSize: 20,

        bold: true,

        color: branding.PRIMARY_COLOR,
      },

      sectionHeading: {
        fontSize: 12,

        bold: true,

        color: branding.SECONDARY_COLOR,
      },
    },

    content,
  };

  const buffer = await new Promise<Buffer>(
    (resolve, reject) => {
      const document =
        printer.createPdfKitDocument(
          definition
        );

      const chunks: Buffer[] = [];

      let totalBytes = 0;

      document.on(
        "data",
        (chunk: Buffer) => {
          totalBytes += chunk.length;

          if (
            totalBytes >
            PDF_EXPORT_LIMITS.MAX_FILE_SIZE_BYTES
          ) {
            document.destroy(
              new BulkManagementError(
                "PDF exceeds the download size limit.",
                "VALIDATION_ERROR"
              )
            );

            return;
          }

          chunks.push(chunk);
        }
      );

      document.on(
        "end",
        () =>
          resolve(
            Buffer.concat(chunks)
          )
      );

      document.on("error", reject);

      document.end();
    }
  );

  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-");

  return {
    buffer,

    fileName:
      `NPCMS_${reportType}_${timestamp}.pdf`,

    contentType: "application/pdf",

    totalRecords:
      dataset.totalRecords,
  };
}