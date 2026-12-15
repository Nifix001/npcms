
import type { Metadata } from "next";

import {
  BulkUploadPage,
} from "@/features/imports/components/bulk-upload-page";

import {
  getBulkJobOptions,
} from "@/features/bulk-management/services/bulk-job-options.service";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

export const metadata: Metadata = {
  title: "Bulk Registration",
};

export default async function Page() {
  await requirePermission(
    PERMISSIONS.IMPORTS_VIEW
  );

  const options = await getBulkJobOptions("imports");

  return (
    <BulkUploadPage
      options={options}
    />
  );
}
