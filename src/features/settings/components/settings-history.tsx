"use client";

import { useState } from "react";

import Link from "next/link";

import {
  ArrowLeft,
  ArrowRight,
  History,
  RefreshCw,
  Loader2,
  Eye,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import {
  Button,
} from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import {
  usePreferredPageSize,
} from "../hooks/use-preferred-page-size";

import {
  useSettingsHistory,
} from "../hooks/use-settings-history";

import {
  SETTINGS_HISTORY_CATEGORY_LABELS,
} from "../constants/settings-history.constants";

import {
  settingsHistoryFilterCategorySchema,
  settingsHistoryPageSizeSchema,
} from "../schemas/settings-history.schema";

import {
  formatHistoryTimestamp,
  getHistoryActionLabel,
  getHistoryTotalPages,
} from "../utils/settings-history.utils";

import {
  SettingsHistoryDetails,
} from "./settings-history-details";

import {
  SETTINGS_HISTORY_CATEGORIES,
  type SettingsHistoryFilters,
  type SettingsHistoryRecord,
} from "../types/settings-history.types";

interface SettingsHistoryProps {
  administratorId: string;

  canViewGlobalHistory: boolean;
}

export function SettingsHistory({
  administratorId,
  canViewGlobalHistory,
}: SettingsHistoryProps) {
  const preferredPageSize =
    usePreferredPageSize();

  const [filters, setFilters] =
    useState<SettingsHistoryFilters>(() => ({
      category: canViewGlobalHistory
        ? "ALL"
        : "PREFERENCES",

      page: 1,

      pageSize: preferredPageSize,
    }));

  const [selectedRecord, setSelectedRecord] =
    useState<SettingsHistoryRecord | null>(
      null
    );

  const historyQuery =
    useSettingsHistory(
      administratorId,
      filters
    );

  const data = historyQuery.data;

  const records =
    data?.records ?? [];

  const totalPages = Math.min(
    10000,

    getHistoryTotalPages(
      data?.total ?? 0,
      filters.pageSize
    )
  );

  const categories =
    canViewGlobalHistory
      ? SETTINGS_HISTORY_CATEGORIES
      : (["PREFERENCES"] as const);

  const showRecords =
    !historyQuery.isError &&
    !historyQuery.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/settings"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />

            Back to settings
          </Link>

          <h1 className="text-2xl font-bold tracking-tight">
            Settings Change History
          </h1>

          <p className="text-sm text-muted-foreground">
            Review recorded configuration
            changes and administrator activity.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={historyQuery.isFetching}
          onClick={() => {
            setSelectedRecord(null);

            void historyQuery.refetch();
          }}
        >
          <RefreshCw
            className={
              historyQuery.isFetching
                ? "size-4 animate-spin"
                : "size-4"
            }
          />

          Refresh
        </Button>
      </div>

      <div className="flex items-start gap-3 rounded-xl border p-4">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />

        <div>
          <p className="text-sm font-medium">
            {canViewGlobalHistory
              ? "Global settings history access"
              : "Personal preference history"}
          </p>

          <p className="mt-1 text-sm text-muted-foreground">
            {canViewGlobalHistory
              ? "You can review platform-wide configuration changes and your own personal preference history."
              : "You can review changes made to your own personal preferences."}
          </p>
        </div>
      </div>

      <Card className="shadow-none">
        <CardContent className="space-y-5 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="history-category"
                className="text-sm font-medium"
              >
                Settings category
              </label>

              <select
                id="history-category"
                value={filters.category}
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                onChange={(event) => {
                  const parsed =
                    settingsHistoryFilterCategorySchema.safeParse(
                      event.target.value
                    );

                  if (!parsed.success) {
                    return;
                  }

                  setSelectedRecord(null);

                  setFilters((current) => ({
                    ...current,

                    category: parsed.data,

                    page: 1,
                  }));
                }}
              >
                {canViewGlobalHistory && (
                  <option value="ALL">
                    All accessible settings
                  </option>
                )}

                {categories.map((category) => (
                  <option
                    key={category}
                    value={category}
                  >
                    {
                      SETTINGS_HISTORY_CATEGORY_LABELS[
                        category
                      ]
                    }
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="history-page-size"
                className="text-sm font-medium"
              >
                Records per page
              </label>

              <select
                id="history-page-size"
                value={filters.pageSize}
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                onChange={(event) => {
                  const parsed =
                    settingsHistoryPageSizeSchema.safeParse(
                      Number(event.target.value)
                    );

                  if (!parsed.success) {
                    return;
                  }

                  setSelectedRecord(null);

                  setFilters((current) => ({
                    ...current,

                    pageSize: parsed.data,

                    page: 1,
                  }));
                }}
              >
                {[10, 20, 50, 100].map(
                  (size) => (
                    <option
                      key={size}
                      value={size}
                    >
                      {size} records
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          {historyQuery.isPending && (
            <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />

              Loading settings history...
            </div>
          )}

          {historyQuery.isError && (
            <div className="space-y-3 rounded-lg border p-5">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-5 text-destructive" />

                <p className="font-medium">
                  Unable to load settings history
                </p>
              </div>

              <p className="text-sm text-muted-foreground">
                {historyQuery.error.message}
              </p>

              <Button
                variant="outline"
                onClick={() =>
                  void historyQuery.refetch()
                }
              >
                Try again
              </Button>
            </div>
          )}

          {showRecords && records.length === 0 && (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-center">
              <History className="size-10 text-muted-foreground" />

              <p className="font-medium">
                No history records found
              </p>

              <p className="max-w-sm text-sm text-muted-foreground">
                Configuration changes will
                appear here when they are
                successfully recorded.
              </p>
            </div>
          )}

          {showRecords && records.length > 0 && (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-212.5 text-left text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="px-4 py-3 font-medium">
                      Activity
                    </th>

                    <th className="px-4 py-3 font-medium">
                      Category
                    </th>

                    <th className="px-4 py-3 font-medium">
                      Version
                    </th>

                    <th className="px-4 py-3 font-medium">
                      Changed at (WAT)
                    </th>

                    <th className="px-4 py-3 text-right font-medium">
                      Details
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {records.map((record) => (
                    <tr
                      key={`${record.category}:${record.id}`}
                      className="border-b last:border-b-0 hover:bg-muted/20"
                    >
                      <td className="px-4 py-4">
                        <p className="font-medium">
                          {getHistoryActionLabel(
                            record.action
                          )}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {record.source ===
                          "FULL_HISTORY"
                            ? "Configuration history"
                            : "Audit event"}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        {
                          SETTINGS_HISTORY_CATEGORY_LABELS[
                            record.category
                          ]
                        }
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <div className="flex items-center gap-2">
                          <span>
                            {record.previousVersion ??
                              "—"}
                          </span>

                          <ArrowRight className="size-3 text-muted-foreground" />

                          <span>
                            {record.newVersion ??
                              "—"}
                          </span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">
                        {formatHistoryTimestamp(
                          record.changedAt
                        )}
                      </td>

                      <td className="px-4 py-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={
                            historyQuery.isFetching
                          }
                          onClick={() =>
                            setSelectedRecord(
                              record
                            )
                          }
                        >
                          <Eye className="size-4" />

                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {showRecords && data && (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">
                {data.total} history records
              </p>

              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={
                    filters.page <= 1 ||
                    historyQuery.isFetching
                  }
                  onClick={() => {
                    setSelectedRecord(null);

                    setFilters((current) => ({
                      ...current,

                      page: Math.max(
                        1,
                        current.page - 1
                      ),
                    }));
                  }}
                >
                  Previous
                </Button>

                <span className="text-sm">
                  Page {filters.page} of{" "}
                  {totalPages}
                </span>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={
                    filters.page >= totalPages ||
                    historyQuery.isFetching
                  }
                  onClick={() => {
                    setSelectedRecord(null);

                    setFilters((current) => ({
                      ...current,

                      page: current.page + 1,
                    }));
                  }}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={
          selectedRecord !== null &&
          !historyQuery.isError
        }
        onOpenChange={(open) => {
          if (!open) {
            setSelectedRecord(null);
          }
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Settings change details
            </DialogTitle>

            <DialogDescription>
              Review the recorded configuration
              changes.
            </DialogDescription>
          </DialogHeader>

          {selectedRecord && (
            <SettingsHistoryDetails
              record={selectedRecord}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}