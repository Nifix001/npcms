"use client";

import {
  Monitor,
  Moon,
  Sun,
  PanelLeft,
  PanelLeftClose,
  Settings2,
  RotateCcw,
  RefreshCw,
  Loader2,
} from "lucide-react";

import { toast } from "sonner";

import { cn } from "@/lib/utils";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

import {
  useAdministratorPreferences,
} from "../providers/administrator-preferences-provider";

import {
  ADMINISTRATOR_PAGE_SIZES,
  type AdministratorTheme,
} from "../types/administrator-preferences.types";

import {
  formatPreferenceTimestamp,
  getDefaultPreferences,
} from "../utils/administrator-preferences.utils";

const THEME_OPTIONS = [
  {
    value: "light",
    label: "Light",
    description: "Light appearance",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Dark",
    description: "Dark appearance",
    icon: Moon,
  },
  {
    value: "system",
    label: "System",
    description: "Follow device settings",
    icon: Monitor,
  },
] as const;

export function AdministratorPreferences() {
  const {
    record,
    isSaving,
    hasConflict,
    savePreferences,
    refreshPreferences,
  } = useAdministratorPreferences();

  const disabled =
    isSaving || hasConflict;

  async function changeTheme(
    theme: AdministratorTheme
  ) {
    if (theme === record.theme) return;

    const success =
      await savePreferences({
        theme,
      });

    if (success) {
      toast.success(
        "Appearance preference saved."
      );
    }
  }

  async function resetPreferences() {
    if (
      !window.confirm(
        "Restore your personal preferences to their default values?"
      )
    ) {
      return;
    }

    const success =
      await savePreferences(
        getDefaultPreferences()
      );

    if (success) {
      toast.success(
        "Default preferences restored."
      );
    }
  }

  return (
    <Card className="shadow-none">
      <CardContent className="space-y-8 p-6">
        <div className="flex items-start gap-3">
          <Settings2 className="mt-1 size-5 text-primary" />

          <div>
            <h2 className="text-lg font-semibold">
              Personal Preferences
            </h2>

            <p className="text-sm text-muted-foreground">
              Customize your administration workspace.
              These settings apply only to your account.
            </p>
          </div>
        </div>

        {hasConflict && (
          <div className="space-y-3 rounded-lg border border-amber-500/30 p-4">
            <p className="text-sm">
              Your preferences may have changed
              in another session. Refresh before
              continuing.
            </p>

            <Button
              variant="outline"
              disabled={isSaving}
              onClick={() =>
                void refreshPreferences()
              }
            >
              <RefreshCw className="size-4" />

              Refresh preferences
            </Button>
          </div>
        )}

        {/* Appearance */}

        <section className="space-y-4">
          <div>
            <h3 className="font-medium">
              Appearance
            </h3>

            <p className="text-sm text-muted-foreground">
              Choose how NPCMS appears on your device.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon;

              const selected =
                record.theme === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  disabled={disabled}
                  onClick={() =>
                    void changeTheme(
                      option.value
                    )
                  }
                  className={cn(
                    "space-y-3 rounded-xl border p-3 text-left transition-colors",
                    selected
                      ? "border-primary ring-1 ring-primary"
                      : "hover:border-primary/40",
                    disabled &&
                      "cursor-not-allowed opacity-60"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-24 items-center justify-center rounded-lg border",
                      option.value === "light" &&
                        "bg-white text-slate-900",
                      option.value === "dark" &&
                        "bg-slate-950 text-white",
                      option.value === "system" &&
                        "bg-muted text-foreground"
                    )}
                  >
                    <Icon className="size-8" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold">
                      {option.label}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {option.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Sidebar */}

        <section className="space-y-4 border-t pt-6">
          <div>
            <h3 className="font-medium">
              Desktop Sidebar
            </h3>

            <p className="text-sm text-muted-foreground">
              Select your preferred navigation layout.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              {
                collapsed: false,
                label: "Expanded",
                icon: PanelLeft,
              },
              {
                collapsed: true,
                label: "Collapsed",
                icon: PanelLeftClose,
              },
            ].map((option) => {
              const Icon = option.icon;

              const selected =
                record.sidebarCollapsed ===
                option.collapsed;

              return (
                <button
                  key={option.label}
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  onClick={() =>
                    void savePreferences({
                      sidebarCollapsed:
                        option.collapsed,
                    })
                  }
                  className={cn(
                    "flex items-center gap-3 rounded-lg border p-4 text-sm font-medium",
                    selected
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted/50",
                    disabled &&
                      "cursor-not-allowed opacity-60"
                  )}
                >
                  <Icon className="size-5" />

                  {option.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Table pagination */}

        <section className="space-y-4 border-t pt-6">
          <div>
            <h3 className="font-medium">
              Table Preferences
            </h3>

            <p className="text-sm text-muted-foreground">
              Default number of records per page
              in supported data tables.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {ADMINISTRATOR_PAGE_SIZES.map(
              (pageSize) => (
                <Button
                  key={pageSize}
                  type="button"
                  variant={
                    record.tablePageSize ===
                    pageSize
                      ? "default"
                      : "outline"
                  }
                  aria-pressed={
                    record.tablePageSize ===
                    pageSize
                  }
                  disabled={disabled}
                  onClick={() =>
                    void savePreferences({
                      tablePageSize: pageSize,
                    })
                  }
                >
                  {pageSize} rows
                </Button>
              )
            )}
          </div>
        </section>

        {/* Regional settings */}

        <section className="space-y-3 border-t pt-6">
          <h3 className="font-medium">
            Regional Settings
          </h3>

          <div className="flex flex-wrap justify-between gap-2 rounded-lg border p-3 text-sm">
            <span className="text-muted-foreground">
              Timezone
            </span>

            <span className="font-medium">
              Africa/Lagos (WAT)
            </span>
          </div>

          <div className="flex flex-wrap justify-between gap-2 rounded-lg border p-3 text-sm">
            <span className="text-muted-foreground">
              Language
            </span>

            <span className="font-medium">
              English (Nigeria)
            </span>
          </div>
        </section>

        {/* Footer */}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-5">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">
              Version {record.version}
            </p>

            <p className="text-xs text-muted-foreground">
              {formatPreferenceTimestamp(
                record.updatedAt
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={isSaving}
              onClick={() =>
                void refreshPreferences()
              }
            >
              <RefreshCw className="size-4" />

              Refresh
            </Button>

            <Button
              variant="outline"
              disabled={disabled}
              onClick={() =>
                void resetPreferences()
              }
            >
              {isSaving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RotateCcw className="size-4" />
              )}

              Restore defaults
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}