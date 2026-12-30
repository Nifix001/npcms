"use client";

import {
  ArrowRight,
  History,
  Info,
} from "lucide-react";

import {
  SETTINGS_HISTORY_CATEGORY_LABELS,
} from "../constants/settings-history.constants";

import {
  formatHistoryTimestamp,
  formatHistoryValue,
  getHistoryActionLabel,
  getSettingsHistoryDifferences,
  humanizeHistoryField,
} from "../utils/settings-history.utils";

import type {
  SettingsHistoryRecord,
} from "../types/settings-history.types";

interface SettingsHistoryDetailsProps {
  record: SettingsHistoryRecord;
}

export function SettingsHistoryDetails({
  record,
}: SettingsHistoryDetailsProps) {
  const differences =
    getSettingsHistoryDifferences(
      record
    );

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <History className="mt-1 size-5 text-primary" />

        <div>
          <h3 className="font-semibold">
            {getHistoryActionLabel(
              record.action
            )}
          </h3>

          <p className="text-sm text-muted-foreground">
            {formatHistoryTimestamp(
              record.changedAt
            )}{" "}
            WAT
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">
            Category
          </p>

          <p className="mt-1 text-sm font-medium">
            {
              SETTINGS_HISTORY_CATEGORY_LABELS[
                record.category
              ]
            }
          </p>
        </div>

        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">
            Version change
          </p>

          <div className="mt-1 flex items-center gap-2 text-sm font-medium">
            <span>
              {record.previousVersion ?? "—"}
            </span>

            <ArrowRight className="size-3" />

            <span>
              {record.newVersion ?? "—"}
            </span>
          </div>
        </div>

        <div className="rounded-lg border p-3 sm:col-span-2">
          <p className="text-xs text-muted-foreground">
            Administrator identifier
          </p>

          <p className="mt-1 break-all font-mono text-xs">
            {record.actorId ?? "Unavailable"}
          </p>
        </div>

        {record.editionId && (
          <div className="rounded-lg border p-3 sm:col-span-2">
            <p className="text-xs text-muted-foreground">
              Championship edition identifier
            </p>

            <p className="mt-1 break-all font-mono text-xs">
              {record.editionId}
            </p>
          </div>
        )}
      </div>

      {record.source === "FULL_HISTORY" ? (
        <section className="space-y-3">
          <h4 className="text-sm font-semibold">
            Configuration changes
          </h4>

          {differences.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No individual field differences
              are available.
            </p>
          ) : (
            differences.map((difference) => (
              <div
                key={difference.field}
                className="space-y-3 rounded-lg border p-4"
              >
                <p className="text-sm font-medium">
                  {difference.label}
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="min-w-0 rounded-md bg-muted/50 p-3">
                    <p className="mb-2 text-xs font-medium text-muted-foreground">
                      Previous value
                    </p>

                    <p className="whitespace-pre-wrap break-all text-sm">
                      {formatHistoryValue(
                        difference.previousValue
                      )}
                    </p>
                  </div>

                  <div className="min-w-0 rounded-md border border-primary/20 bg-primary/5 p-3">
                    <p className="mb-2 text-xs font-medium text-muted-foreground">
                      New value
                    </p>

                    <p className="whitespace-pre-wrap break-all text-sm">
                      {formatHistoryValue(
                        difference.newValue
                      )}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      ) : (
        <section className="space-y-3">
          <div className="flex items-start gap-2 rounded-lg border p-3">
            <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />

            <p className="text-sm text-muted-foreground">
              This record originates from the
              centralized audit log. Complete
              previous and new configuration
              snapshots are not available.
            </p>
          </div>

          <h4 className="text-sm font-semibold">
            Audit metadata
          </h4>

          {Object.entries(
            record.newValue ?? {}
          ).map(([key, value]) => (
            <div
              key={key}
              className="flex flex-wrap justify-between gap-3 rounded-lg border p-3 text-sm"
            >
              <span className="text-muted-foreground">
                {humanizeHistoryField(key)}
              </span>

              <span className="break-all font-medium">
                {formatHistoryValue(value)}
              </span>
            </div>
          ))}
        </section>
      )}

      {record.changedFields.length > 0 && (
        <section className="space-y-3">
          <h4 className="text-sm font-semibold">
            Recorded changed fields
          </h4>

          <div className="flex flex-wrap gap-2">
            {record.changedFields.map(
              (field) => (
                <span
                  key={field}
                  className="rounded-md border px-2 py-1 text-xs"
                >
                  {humanizeHistoryField(
                    field
                  )}
                </span>
              )
            )}
          </div>
        </section>
      )}

      <div className="border-t pt-4">
        <p className="text-xs text-muted-foreground">
          Record reference
        </p>

        <p className="mt-1 break-all font-mono text-xs">
          {record.id}
        </p>

        <p className="mt-3 text-xs text-muted-foreground">
          History records are read-only and
          cannot be modified from this interface.
        </p>
      </div>
    </div>
  );
}