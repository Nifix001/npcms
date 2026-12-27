import Link from "next/link";

import {
  ArrowLeft,
} from "lucide-react";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  getBulkIdCardOptions,
  listBulkIdCardCandidates,
} from "@/features/id-cards/services/bulk-id-card-query.service";

import {
  BulkIdCardCentre,
} from "@/features/id-cards/components/bulk-id-card-centre";

export default async function Page() {
  await requirePermission(
    PERMISSIONS.ID_CARDS_GENERATE
  );

  const [
    options,
    initialCandidates,
  ] = await Promise.all([
    getBulkIdCardOptions(),

    listBulkIdCardCandidates({}),
  ]);

  return (
    <div className="space-y-6">
      <Link
        href="/id-cards"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />

        Back to ID cards
      </Link>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Bulk ID Card Centre
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Issue, retrieve and print
          participant ID cards in batches.
        </p>
      </div>

      <BulkIdCardCentre
        options={options}
        initialCandidates={
          initialCandidates
        }
      />
    </div>
  );
}