import type { Metadata } from "next";

import {
  BulkUploadPage,
} from "@/features/imports/components/bulk-upload-page";

export const metadata: Metadata = {
  title: "Bulk Registration",
};

export default function Page() {
  return <BulkUploadPage />;
}