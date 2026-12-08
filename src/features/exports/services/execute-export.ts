import type {
  AdminProfile,
} from "@/types/auth.types";

import {
  useNPCMSStore,
} from "@/stores/npcms-store";

import {
  getExportColumns,
} from "../constants/export-columns";

import {
  filterParticipants,
  buildParticipantExportRows,
  buildSchoolExportRows,
} from "./export-data";

import {
  generateExportFile,
} from "./export-file";

import type {
  ExportCategory,
  ExportFilters,
  ExportFormat,
  ExportJob,
} from "../types/export.types";

interface ExecuteExportInput {
  category: ExportCategory;
  format: ExportFormat;
  filters: ExportFilters;
  selectedColumns: string[];
  admin: AdminProfile;
}

export async function executeExport({
  category,
  format,
  filters,
  selectedColumns,
  admin,
}: ExecuteExportInput): Promise<ExportJob> {
  const store = useNPCMSStore.getState();

  if (
    admin.role === "STATE_ADMIN" &&
    !admin.stateId
  ) {
    throw new Error("No assigned state.");
  }

  const effectiveFilters: ExportFilters = {
    ...filters,

    stateId:
      admin.role === "STATE_ADMIN"
        ? admin.stateId!
        : filters.stateId,
  };

  const columns = getExportColumns(category).filter(
    (column) =>
      selectedColumns.includes(column.key)
  );

  const rows =
    category === "SCHOOLS"
      ? buildSchoolExportRows(
          store.schools,
          store.participants,
          effectiveFilters,
          admin
        )
      : buildParticipantExportRows(
          filterParticipants(
            store.participants,
            effectiveFilters,
            admin
          )
        );

  const date = new Date()
    .toISOString()
    .slice(0, 10);

  const fileName = [
    "NPCMS",
    category,
    effectiveFilters.stateId.toUpperCase(),
    date,
  ].join("-") + `.${format.toLowerCase()}`;

  const job: ExportJob = {
    id: crypto.randomUUID(),
    fileName,
    category,
    format,

    filters: effectiveFilters,

    columns: columns.map(
      (column) => column.key
    ),

    totalRecords: rows.length,
    status: "PROCESSING",

    stateId:
      effectiveFilters.stateId === "all"
        ? null
        : effectiveFilters.stateId,

    exportedBy: admin.id,
    exportedByName: admin.fullName,
    exportedAt: new Date().toISOString(),
  };

  try {
    await generateExportFile(
      rows,
      columns,
      format,
      fileName
    );
  } catch (error) {
    const failedJob: ExportJob = {
      ...job,
      status: "FAILED",

      error:
        error instanceof Error
          ? error.message
          : "Export failed.",
    };

    store.addExportJob(failedJob, admin);

    throw error;
  }

  const completedJob: ExportJob = {
    ...job,
    status: "COMPLETED",
  };

  store.addExportJob(completedJob, admin);

  return completedJob;
}
