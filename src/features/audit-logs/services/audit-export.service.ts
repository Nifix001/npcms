import "server-only";

import { randomUUID } from "node:crypto";

import ExcelJS from "exceljs";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  recordAdministratorAuditEvent,
} from "./audit-recording.service";

import {
  getAuditLogs,
} from "./audit-query.service";

import {
  AUDIT_EXPORT_HEADERS,
  AUDIT_EXPORT_LIMITS,
  type AuditExportFormat,
} from "../constants/audit-details.constants";

import {
  auditQuerySchema,
} from "../schemas/audit-query.schema";

import {
  createAuditCsv,
  createAuditExportRow,
  createAuditExportFilename,
} from "../utils/audit-export.utils";

import type {
  AuditQuery,
  AuditListRecord,
} from "../types/audit-query.types";

interface AuditExportResult {

  bytes: Uint8Array;

  filename: string;

  contentType: string;

  recordCount: number;

}

export class AuditExportLimitError extends Error {

  constructor(message: string) {
    super(message);
    this.name = "AuditExportLimitError";
  }

}

async function retrieveExportRecords(
  query: AuditQuery
): Promise<AuditListRecord[]> {

  const pageSize =
    AUDIT_EXPORT_LIMITS.BATCH_SIZE;

  const firstPage = await getAuditLogs({

    ...query,

    page: 1,

    pageSize,

  });

  if (
    firstPage.pagination.total >
    AUDIT_EXPORT_LIMITS.MAX_RECORDS
  ) {

    throw new AuditExportLimitError(
      "Too many audit records. Refine your filters before exporting."
    );

  }

  const records = [...firstPage.records];

  const seen = new Set(
    records.map(
      (record) => `${record.source}:${record.id}`
    )
  );

  for (
    let page = 2;
    page <= firstPage.pagination.totalPages;
    page++
  ) {

    const result = await getAuditLogs({

      ...query,

      page,

      pageSize,

    });

    if (
      result.pagination.total !==
      firstPage.pagination.total
    ) {

      throw new AuditExportLimitError(
        "Audit history changed during export. Please retry."
      );

    }

    for (const record of result.records) {

      const key = `${record.source}:${record.id}`;

      if (seen.has(key)) {

        throw new AuditExportLimitError(
          "Audit history changed during export. Please retry."
        );

      }

      seen.add(key);

      records.push(record);

      if (
        records.length >
        AUDIT_EXPORT_LIMITS.MAX_RECORDS
      ) {

        throw new AuditExportLimitError(
          "Audit export record limit exceeded."
        );

      }

    }

  }

  if (
    records.length !== firstPage.pagination.total
  ) {

    throw new AuditExportLimitError(
      "Audit history changed during export. Please retry."
    );

  }

  return records;

}

async function createAuditWorkbook(
  records: AuditListRecord[]
): Promise<Uint8Array> {

  const workbook = new ExcelJS.Workbook();

  workbook.creator = "NPCMS";

  workbook.created = new Date();

  const worksheet = workbook.addWorksheet(
    "Audit Logs",
    {
      views: [
        {
          state: "frozen",
          ySplit: 1,
        },
      ],
    }
  );

  worksheet.columns = AUDIT_EXPORT_HEADERS.map(
    (header, index) => ({
      header,
      key: `column_${index}`,
      width: index === 0 ||
        index === 5 ||
        index === 9
        ? 40
        : 26,
    })
  );

  const headerRow = worksheet.getRow(1);

  headerRow.height = 28;

  headerRow.font = {
    bold: true,
    color: { argb: "FFFFFFFF" },
  };

  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF14532D" },
  };

  headerRow.alignment = {
    vertical: "middle",
  };

  for (const record of records) {

    worksheet.addRow(
      createAuditExportRow(record)
    );

  }

  worksheet.autoFilter = {
    from: "A1",
    to: "L1",
  };

  const buffer = await workbook.xlsx.writeBuffer();

  return new Uint8Array(buffer);

}

export async function generateAuditExport(
  input: AuditQuery,
  format: AuditExportFormat
): Promise<AuditExportResult> {

  const admin = await authorizeAction(
    PERMISSIONS.AUDIT_LOGS_VIEW
  );

  const query = auditQuerySchema.parse(input);

  const records = await retrieveExportRecords(
    query
  );

  const bytes = format === "CSV"

    ? new TextEncoder().encode(
        createAuditCsv(records)
      )

    : await createAuditWorkbook(records);

  if (
    bytes.byteLength >
    AUDIT_EXPORT_LIMITS.MAX_FILE_BYTES
  ) {

    throw new AuditExportLimitError(
      "The generated file is too large. Refine your filters."
    );

  }

  // Reauthorize before recording and releasing the file.

  const currentAdmin = await authorizeAction(
    PERMISSIONS.AUDIT_LOGS_VIEW
  );

  if (
    currentAdmin.id !== admin.id ||
    currentAdmin.role !== admin.role ||
    currentAdmin.stateUuid !== admin.stateUuid
  ) {

    throw new Error(
      "Administrator access changed during export."
    );

  }

  const exportId = randomUUID();

  // Fail closed: do not release the export if
  // its audit event cannot be recorded.

  await recordAdministratorAuditEvent(
    PERMISSIONS.AUDIT_LOGS_VIEW,
    {

      event: "AUDIT_EXPORT_GENERATED",

      resourceId: exportId,

      stateId: admin.role === "STATE_ADMIN"
        ? admin.stateUuid ?? undefined
        : query.stateId,

      metadata: {

        format,

        recordCount: records.length,

      },

    }
  );

  return {

    bytes,

    filename: createAuditExportFilename(format),

    contentType: format === "CSV"

      ? "text/csv; charset=utf-8"

      : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

    recordCount: records.length,

  };

}