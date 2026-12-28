"use client";

import Link from "next/link";

import {
  CreditCard,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  IdCardPreviewDialog,
} from "./id-card-preview-dialog";

import {
  IdCardLifecycleStatus,
} from "./id-card-lifecycle-history";

import {
  formatIdCardDate,
  formatIdCardValidUntil,
} from "../utils/id-card-formatters";

import type {
  IdCardDashboardResult,
} from "../types/id-card-dashboard.types";

interface Props {
  data: IdCardDashboardResult;

  canGenerate: boolean;

  busy?: boolean;

  onPageChange: (
    page: number
  ) => void;

  onPageSizeChange: (
    pageSize: number
  ) => void;
}

export function IdCardDashboardTable({
  data,
  canGenerate,
  busy = false,
  onPageChange,
  onPageSizeChange,
}: Props) {
  const totalPages =
    Math.max(
      1,
      Math.ceil(
        data.total /
        data.pageSize
      )
    );

  const firstRecord =
    data.cards.length === 0
      ? 0
      : (
          data.page - 1
        ) * data.pageSize + 1;

  const lastRecord =
    data.cards.length === 0
      ? 0
      : firstRecord +
        data.cards.length - 1;

  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <div>
          <h2 className="font-semibold">
            Issued ID Cards
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            {data.total.toLocaleString(
              "en-NG"
            )} matching records
          </p>
        </div>

        <select
          aria-label="Records per page"
          value={data.pageSize}
          disabled={busy}
          onChange={(event) =>
            onPageSizeChange(
              Number(
                event.target.value
              )
            )
          }
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value={20}>
            20 per page
          </option>

          <option value={50}>
            50 per page
          </option>

          <option value={100}>
            100 per page
          </option>
        </select>
      </div>

      {data.cards.length === 0 ? (
        <div className="p-12 text-center">
          <CreditCard className="mx-auto size-12 text-muted-foreground" />

          <h3 className="mt-4 font-semibold">
            No ID cards found
          </h3>

          <p className="mt-2 text-sm text-muted-foreground">
            Try adjusting your filters or
            issue a card from an eligible
            participant&apos;s profile.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-275 text-left text-sm">
            <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="p-4 font-medium">
                  Card Number
                </th>

                <th className="p-4 font-medium">
                  Participant
                </th>

                <th className="p-4 font-medium">
                  School / State
                </th>

                <th className="p-4 font-medium">
                  Status
                </th>

                <th className="p-4 font-medium">
                  Issued
                </th>

                <th className="p-4 font-medium">
                  Valid Until
                </th>

                <th className="p-4 font-medium">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {data.cards.map((card) => (
                <tr
                  key={card.cardId}
                  className="border-b last:border-0 hover:bg-muted/20"
                >
                  <td className="p-4">
                    <p className="font-medium">
                      {card.cardNumber}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Version{" "}
                      {String(
                        card.version
                      ).padStart(2, "0")}
                    </p>
                  </td>

                  <td className="p-4">
                    <p className="font-medium">
                      {card.participantName}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {card.registrationId}
                    </p>
                  </td>

                  <td className="p-4">
                    <p>
                      {card.schoolName}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {card.stateName}
                    </p>
                  </td>

                  <td className="p-4">
                    <IdCardLifecycleStatus
                      status={card.status}
                    />
                  </td>

                  <td className="whitespace-nowrap p-4">
                    {formatIdCardDate(
                      card.issuedAt
                    )}
                  </td>

                  <td className="whitespace-nowrap p-4">
                    {formatIdCardValidUntil(
                      card.expiresAt
                    )}
                  </td>

                  <td className="p-4">
                    <div className="flex flex-wrap gap-2">
                      {canGenerate &&
                        !busy &&
                        card.status === "ACTIVE" && (
                          <IdCardPreviewDialog
                            cardId={card.cardId}
                          />
                        )}

                      <Link
                        href={`/participants/${card.participantId}#participant-id-card-management`}
                        className="inline-flex h-8 items-center justify-center gap-2 rounded-md border bg-background px-3 text-xs font-medium hover:bg-muted"
                      >
                        <ExternalLink className="size-3.5" />

                        Manage
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4">
        <p className="text-sm text-muted-foreground">
          Showing {firstRecord}–{lastRecord}{" "}
          of {data.total} records
        </p>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={
              busy ||
              data.page <= 1
            }
            onClick={() =>
              onPageChange(
                data.page - 1
              )
            }
          >
            <ChevronLeft className="size-4" />

            Previous
          </Button>

          <span className="px-2 text-sm">
            {data.page} / {totalPages}
          </span>

          <Button
            variant="outline"
            size="sm"
            disabled={
              busy ||
              data.page >= totalPages ||
              data.page >= 10000
            }
            onClick={() =>
              onPageChange(
                data.page + 1
              )
            }
          >
            Next

            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}