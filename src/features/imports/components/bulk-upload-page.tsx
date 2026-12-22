"use client";

import { useAdmin } from "@/providers/admin-provider";
import { PERMISSIONS } from "@/features/authorization/constants/permissions";
import { hasPermission } from "@/features/authorization/utils/permissions";
import type { BulkJobOptions } from "@/features/bulk-management/types/bulk-job-options.types";
import { ImportJobHistory } from "@/features/bulk-management/components/import-job-history";

import { RegistrationTemplateDownload } from "./registration-template-download";
import { RegistrationImportPanel } from "./registration-import-panel";

interface BulkUploadPageProps {
  options: BulkJobOptions;
}

export function BulkUploadPage({ options }: BulkUploadPageProps) {
  const { admin, isNationalAdmin } = useAdmin();
  const canImport = hasPermission(admin.role, PERMISSIONS.IMPORTS_CREATE);
  const scopeKey = `${admin.id}:${admin.stateUuid ?? "national"}:${options.currentEdition?.id ?? "none"}`;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Bulk Registration</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Download the multisport registration template, upload a completed spreadsheet,
          and validate records against the championship database.
        </p>
      </header>

      <div className="rounded-lg border bg-muted/30 p-4 text-sm">
        {isNationalAdmin
          ? "You can prepare registrations for active states and jurisdictions."
          : `You can only prepare registrations for ${admin.stateName ?? "your assigned state"}.`}
        {" "}Validated records are not yet registered.
      </div>

      <RegistrationTemplateDownload
        key={scopeKey}
        options={options}
        isNationalAdmin={isNationalAdmin}
        assignedStateId={admin.stateUuid}
        canDownload={canImport}
      />

      <RegistrationImportPanel
        key={scopeKey}
        options={options}
        isNationalAdmin={isNationalAdmin}
        assignedStateId={admin.stateUuid}
        canImport={canImport}
      />

      <ImportJobHistory states={options.states} editions={options.editions} />
    </div>
  );
}
