"use client";

import {
  Building2,
  Globe,
  Loader2,
  LockKeyhole,
  Mail,
  Pencil,
  Phone,
  RotateCcw,
  Save,
  Settings2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  useGeneralPlatformSettings,
} from "../hooks/use-general-platform-settings";

import {
  formatPlatformSettingsTimestamp,
} from "../utils/platform-settings.utils";

import {
  SettingsSaveConfirmation,
} from "./settings-save-confirmation";

import {
  SettingsConflictNotice,
} from "./settings-conflict-notice";

import type {
  GeneralPlatformSettingsRecord,
} from "../types/platform-settings.types";

interface GeneralSettingsFormProps {
  initialRecord: GeneralPlatformSettingsRecord;
}

export function GeneralSettingsForm({
  initialRecord,
}: GeneralSettingsFormProps) {
  const settings = useGeneralPlatformSettings(
    initialRecord
  );

  const {
    record,
    form,
    isEditing,
    isSaving,
    isRefreshing,
    hasConflict,
    hasUnsavedChanges,
    pendingUpdate,
    saveError,
  } = settings;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  const disabled =
    !record.canManage ||
    !isEditing ||
    isSaving ||
    isRefreshing ||
    hasConflict ||
    pendingUpdate !== null;

  return (
    <section className="space-y-6 rounded-xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-3 text-primary">
            <Settings2 className="size-5" />
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-semibold">
              General settings
            </h2>

            <p className="text-sm text-muted-foreground">
              Manage platform identity, support information
              and regional configuration.
            </p>
          </div>
        </div>

        <span className="rounded-full border px-3 py-1 text-xs font-medium">
          Version {record.version}
        </span>
      </div>

      {hasConflict && (
        <SettingsConflictNotice
          isRefreshing={isRefreshing}
          onReload={settings.reloadSettings}
        />
      )}

      {!record.canManage && (
        <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4">
          <LockKeyhole className="size-5 shrink-0 text-muted-foreground" />

          <div>
            <p className="text-sm font-medium">
              Read-only access
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Only super administrators can modify
              platform-wide settings.
            </p>
          </div>
        </div>
      )}

      <form
        noValidate
        onSubmit={handleSubmit(settings.requestSave)}
        className="space-y-6"
      >
        <input
          type="hidden"
          {...register("timezone")}
        />

        <input
          type="hidden"
          {...register("locale")}
        />

        {/* Platform identity */}

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="size-4 text-muted-foreground" />

            <h3 className="text-sm font-semibold">
              Platform identity
            </h3>
          </div>

          <div className="space-y-2">
            <Label htmlFor="platformName">
              Platform name
            </Label>

            <Input
              id="platformName"
              {...register("platformName")}
              disabled={disabled}
              maxLength={150}
              aria-invalid={!!errors.platformName}
            />

            {errors.platformName && (
              <p role="alert" className="text-xs text-destructive">
                {errors.platformName.message}
              </p>
            )}

            <p className="text-xs text-muted-foreground">
              The full official name of the platform.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="platformShortName">
                Platform abbreviation
              </Label>

              <Input
                id="platformShortName"
                {...register("platformShortName")}
                disabled={disabled}
                maxLength={20}
                className="uppercase"
                aria-invalid={!!errors.platformShortName}
              />

              {errors.platformShortName && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.platformShortName.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="organizationName">
                Organization name
              </Label>

              <Input
                id="organizationName"
                {...register("organizationName")}
                disabled={disabled}
                maxLength={150}
                aria-invalid={!!errors.organizationName}
              />

              {errors.organizationName && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.organizationName.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Support information */}

        <div className="space-y-4 border-t pt-6">
          <h3 className="text-sm font-semibold">
            Support information
          </h3>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="supportEmail">
                <Mail className="size-4" />
                Support email
              </Label>

              <Input
                id="supportEmail"
                type="email"
                placeholder="support@example.org"
                {...register("supportEmail")}
                disabled={disabled}
                maxLength={254}
                aria-invalid={!!errors.supportEmail}
              />

              {errors.supportEmail && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.supportEmail.message}
                </p>
              )}

              <p className="text-xs text-muted-foreground">
                Optional official support email address.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="supportPhone">
                <Phone className="size-4" />
                Support phone
              </Label>

              <Input
                id="supportPhone"
                type="tel"
                placeholder="+2348012345678"
                {...register("supportPhone")}
                disabled={disabled}
                maxLength={16}
                aria-invalid={!!errors.supportPhone}
              />

              {errors.supportPhone && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.supportPhone.message}
                </p>
              )}

              <p className="text-xs text-muted-foreground">
                Optional phone number in international format.
              </p>
            </div>
          </div>
        </div>

        {/* Regional configuration */}

        <div className="space-y-4 border-t pt-6">
          <div className="flex items-center gap-2">
            <Globe className="size-4 text-muted-foreground" />

            <h3 className="text-sm font-semibold">
              Regional configuration
            </h3>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="displayTimezone">
                Timezone
              </Label>

              <Input
                id="displayTimezone"
                value="Africa/Lagos (WAT)"
                readOnly
                disabled
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="displayLocale">
                Locale
              </Label>

              <Input
                id="displayLocale"
                value="English (Nigeria)"
                readOnly
                disabled
              />
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Regional settings are fixed to maintain
            consistent nationwide dates, times and
            reporting formats.
          </p>
        </div>

        {/* Update metadata and form actions */}

        <div className="space-y-4 border-t pt-5">
          <p className="text-xs text-muted-foreground">
            Last updated:{" "}
            {formatPlatformSettingsTimestamp(
              record.updatedAt
            )}{" "}
            WAT
          </p>

          {hasUnsavedChanges && (
            <p className="text-sm text-amber-600 dark:text-amber-400">
              You have unsaved changes.
            </p>
          )}

          {saveError && !pendingUpdate && !hasConflict && (
            <p role="alert" className="text-sm text-destructive">
              {saveError}
            </p>
          )}

          {record.canManage && (
            <div className="flex flex-wrap justify-end gap-2">
              {!isEditing ? (
                <Button
                  type="button"
                  onClick={settings.startEditing}
                  disabled={isRefreshing}
                >
                  <Pencil className="size-4" />
                  Edit settings
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={
                      isSaving ||
                      isRefreshing ||
                      pendingUpdate !== null
                    }
                    onClick={settings.cancelEditing}
                  >
                    Cancel
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    disabled={
                      disabled ||
                      !hasUnsavedChanges
                    }
                    onClick={settings.resetChanges}
                  >
                    <RotateCcw className="size-4" />
                    Reset
                  </Button>

                  <Button
                    type="submit"
                    disabled={
                      disabled ||
                      !hasUnsavedChanges
                    }
                  >
                    {isSaving ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Save className="size-4" />
                    )}

                    {isSaving
                      ? "Saving..."
                      : "Save changes"}
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </form>

      <SettingsSaveConfirmation
        pendingUpdate={pendingUpdate}
        isSaving={isSaving}
        error={saveError}
        onConfirm={settings.confirmSave}
        onCancel={settings.cancelConfirmation}
      />
    </section>
  );
}