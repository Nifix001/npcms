"use client";

import {
  ArrowRight,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  formatGeneralSettingValue,
} from "../utils/general-settings-form.utils";

import type {
  PendingGeneralSettingsUpdate,
} from "../types/general-settings-form.types";

interface SettingsSaveConfirmationProps {
  pendingUpdate: PendingGeneralSettingsUpdate | null;
  isSaving: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function SettingsSaveConfirmation({
  pendingUpdate,
  isSaving,
  error,
  onConfirm,
  onCancel,
}: SettingsSaveConfirmationProps) {
  return (
    <Dialog
      open={pendingUpdate !== null}
      onOpenChange={(open) => {
        if (!open && !isSaving) {
          onCancel();
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            Confirm platform settings update
          </DialogTitle>

          <DialogDescription>
            Review the changes below before updating
            the nationwide NPCMS configuration.
          </DialogDescription>
        </DialogHeader>

        {pendingUpdate && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border p-3">
              <span className="text-sm text-muted-foreground">
                Current settings version
              </span>

              <span className="text-sm font-medium">
                {pendingUpdate.expectedVersion}
              </span>
            </div>

            <div className="space-y-3">
              {pendingUpdate.changes.map((change) => (
                <div
                  key={change.field}
                  className="space-y-2 rounded-lg border p-3"
                >
                  <p className="text-sm font-medium">
                    {change.label}
                  </p>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1 rounded-md bg-muted/50 p-2">
                      <p className="text-xs text-muted-foreground">
                        Previous value
                      </p>

                      <p className="mt-1 break-all text-sm">
                        {formatGeneralSettingValue(
                          change.previousValue
                        )}
                      </p>
                    </div>

                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" />

                    <div className="min-w-0 flex-1 rounded-md border p-2">
                      <p className="text-xs text-muted-foreground">
                        New value
                      </p>

                      <p className="mt-1 break-all text-sm font-medium">
                        {formatGeneralSettingValue(
                          change.newValue
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />

              <p className="text-xs leading-relaxed text-muted-foreground">
                This update will be recorded in the
                immutable settings history and
                centralized audit logs.
              </p>
            </div>

            {error && (
              <p
                role="alert"
                className="text-sm text-destructive"
              >
                {error}
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={onCancel}
          >
            Cancel
          </Button>

          <Button
            type="button"
            disabled={isSaving || !pendingUpdate}
            onClick={onConfirm}
          >
            {isSaving && (
              <Loader2 className="size-4 animate-spin" />
            )}

            {isSaving
              ? "Saving settings..."
              : "Confirm update"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}