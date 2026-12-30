"use client";

import {
  useRef,
  useState,
} from "react";

import {
  CalendarDays,
  Plus,
  RefreshCw,
  Save,
  Trophy,
} from "lucide-react";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import {
  createChampionshipEditionAction,
  getChampionshipSettingsAction,
  updateChampionshipEditionAction,
} from "../actions/championship-settings.actions";

import {
  createChampionshipEditionSchema,
  updateChampionshipEditionSchema,
} from "../schemas/championship-settings.schema";

import {
  CHAMPIONSHIP_STATUS_LABELS,
  CHAMPIONSHIP_STATUS_TRANSITIONS,
  formatChampionshipTimestamp,
  fromWatDateTimeInput,
  getCurrentChampionshipEdition,
  toWatDateTimeInput,
} from "../utils/championship-settings.utils";

import type {
  ChampionshipEdition,
  ChampionshipSettings as SettingsData,
  ChampionshipStatus,
} from "../types/championship-settings.types";

import {
  ChampionshipRegistrationStatus,
} from "./championship-registration-status";

interface ChampionshipSettingsProps {
  initialSettings: SettingsData;
}

interface EditionForm {
  name: string;
  status: ChampionshipStatus;
  opensAt: string;
  closesAt: string;
  registrationEnabled: boolean;
  makeCurrent: boolean;
}

function createEditionForm(
  edition: ChampionshipEdition
): EditionForm {
  return {
    name: edition.name,
    status: edition.status,
    opensAt: toWatDateTimeInput(
      edition.registrationOpensAt
    ),
    closesAt: toWatDateTimeInput(
      edition.registrationClosesAt
    ),
    registrationEnabled:
      edition.registrationEnabled,
    makeCurrent: false,
  };
}

const selectClassName =
  "flex h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-50";

export function ChampionshipSettings({
  initialSettings,
}: ChampionshipSettingsProps) {
  const router = useRouter();

  const initialEdition =
    getCurrentChampionshipEdition(
      initialSettings.editions
    ) ??
    initialSettings.editions[0] ??
    null;

  const [settings, setSettings] =
    useState(initialSettings);

  const [selectedId, setSelectedId] =
    useState<string | null>(
      initialEdition?.id ?? null
    );

  const [form, setForm] =
    useState<EditionForm | null>(
      initialEdition
        ? createEditionForm(initialEdition)
        : null
    );

  const [editing, setEditing] =
    useState(false);

  const [creating, setCreating] =
    useState(false);

  const [newYear, setNewYear] =
    useState("");

  const [newName, setNewName] =
    useState("");

  const [pending, setPending] =
    useState(false);

  const [conflict, setConflict] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const requestLock = useRef(false);

  const currentEdition =
    getCurrentChampionshipEdition(
      settings.editions
    );

  const selectedEdition =
    settings.editions.find(
      (edition) => edition.id === selectedId
    ) ?? null;

  const canEdit =
    settings.canManage &&
    selectedEdition?.status !== "ARCHIVED";

  function applySettings(
    next: SettingsData,
    preferredId?: string
  ) {
    const edition =
      next.editions.find(
        (item) =>
          item.id ===
          (preferredId ?? selectedId)
      ) ??
      getCurrentChampionshipEdition(
        next.editions
      ) ??
      next.editions[0] ??
      null;

    setSettings(next);
    setSelectedId(edition?.id ?? null);

    setForm(
      edition
        ? createEditionForm(edition)
        : null
    );

    setEditing(false);
    setConflict(false);
    setError(null);
  }

  function selectEdition(
    edition: ChampionshipEdition
  ) {
    if (
      editing &&
      !window.confirm(
        "Discard your unsaved championship changes?"
      )
    ) {
      return;
    }

    setSelectedId(edition.id);
    setForm(createEditionForm(edition));
    setEditing(false);
    setError(null);
    setConflict(false);
  }

  function updateField<
    K extends keyof EditionForm
  >(
    field: K,
    value: EditionForm[K]
  ) {
    setForm((previous) =>
      previous
        ? {
            ...previous,
            [field]: value,
          }
        : previous
    );
  }

  async function refreshSettings() {
    if (requestLock.current) {
      return;
    }

    if (
      editing &&
      !window.confirm(
        "Reload settings and discard unsaved changes?"
      )
    ) {
      return;
    }

    requestLock.current = true;
    setPending(true);
    setError(null);

    try {
      const result =
        await getChampionshipSettingsAction();

      if (!result.success) {
        setError(result.error);
        return;
      }

      applySettings(result.data);
      toast.success("Championship settings refreshed.");
    } catch {
      setError(
        "Unable to refresh championship settings."
      );
    } finally {
      requestLock.current = false;
      setPending(false);
    }
  }

  async function createEdition() {
    if (
      requestLock.current ||
      !settings.canManage
    ) {
      return;
    }

    const parsed =
      createChampionshipEditionSchema.safeParse({
        year: Number(newYear),
        name: newName,
      });

    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ??
          "Invalid championship details."
      );
      return;
    }

    if (
      !window.confirm(
        `Create the ${parsed.data.year} championship edition as a draft?`
      )
    ) {
      return;
    }

    requestLock.current = true;
    setPending(true);
    setError(null);

    try {
      const result =
        await createChampionshipEditionAction(
          parsed.data
        );

      if (!result.success) {
        setError(result.error);
        return;
      }

      const created =
        result.data.editions.find(
          (edition) =>
            edition.year === parsed.data.year
        );

      applySettings(
        result.data,
        created?.id
      );

      setCreating(false);
      setNewYear("");
      setNewName("");

      toast.success(
        "Championship edition created."
      );

      router.refresh();
    } catch {
      setError(
        "Unable to create the championship edition. Refresh before retrying."
      );
    } finally {
      requestLock.current = false;
      setPending(false);
    }
  }

  async function saveEdition() {
    if (
      !form ||
      !selectedEdition ||
      !canEdit ||
      conflict ||
      requestLock.current
    ) {
      return;
    }

    let opensAt: string | null;
    let closesAt: string | null;

    try {
      opensAt = fromWatDateTimeInput(
        form.opensAt
      );

      closesAt = fromWatDateTimeInput(
        form.closesAt
      );
    } catch {
      setError("Invalid registration dates.");
      return;
    }

    const parsed =
      updateChampionshipEditionSchema.safeParse({
        editionId: selectedEdition.id,
        expectedVersion:
          selectedEdition.version,
        name: form.name,
        status: form.status,
        registrationEnabled:
          form.registrationEnabled,
        registrationOpensAt: opensAt,
        registrationClosesAt: closesAt,
        makeCurrent: form.makeCurrent,
      });

    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ??
          "Invalid championship settings."
      );
      return;
    }

    const confirmation =
      form.makeCurrent
        ? "Make this the current championship edition? Registration for the previous current edition will be disabled."
        : "Save these championship settings? Changes may affect participant registration immediately.";

    if (!window.confirm(confirmation)) {
      return;
    }

    requestLock.current = true;
    setPending(true);
    setError(null);

    try {
      const result =
        await updateChampionshipEditionAction(
          parsed.data
        );

      if (!result.success) {
        setError(result.error);

        if (result.code === "CONFLICT") {
          setConflict(true);
        }

        return;
      }

      applySettings(
        result.data,
        selectedEdition.id
      );

      toast.success(
        "Championship settings saved."
      );

      router.refresh();
    } catch {
      setConflict(true);

      setError(
        "The save result could not be confirmed. Refresh settings before retrying."
      );
    } finally {
      requestLock.current = false;
      setPending(false);
    }
  }

  return (
    <section className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Trophy className="size-5" />
            Championship settings
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Manage championship editions and
            participant registration periods.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={refreshSettings}
        >
          <RefreshCw
            className={cn(
              "mr-2 size-4",
              pending && "animate-spin"
            )}
          />
          Refresh
        </Button>
      </div>

      {/* Current edition summary */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            Current championship
          </p>

          <p className="mt-2 text-3xl font-bold">
            {currentEdition?.year ?? "—"}
          </p>

          <p className="mt-1 text-sm">
            {currentEdition?.name ??
              "No current edition"}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            Total championship editions
          </p>

          <p className="mt-2 text-3xl font-bold">
            {settings.editions.length}
          </p>

          <p className="mt-1 text-sm text-muted-foreground">
            Historical and upcoming editions
          </p>
        </div>
      </div>

      <ChampionshipRegistrationStatus
        edition={currentEdition}
        serverTime={settings.serverTime}
      />

      {!settings.canManage && (
        <div className="rounded-lg border bg-muted/30 p-3 text-sm">
          You have read-only access to
          championship settings.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {error}

          {conflict && (
            <p className="mt-2">
              Refresh the settings before
              attempting another update.
            </p>
          )}
        </div>
      )}

      {/* Edition selection */}
      <div className="rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <h3 className="font-semibold">
            Championship editions
          </h3>

          {settings.canManage && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pending || editing}
              onClick={() =>
                setCreating(!creating)
              }
            >
              <Plus className="mr-2 size-4" />
              New edition
            </Button>
          )}
        </div>

        {creating && (
          <div className="space-y-4 border-b p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="new-year">
                  Championship year
                </Label>

                <Input
                  id="new-year"
                  type="number"
                  min={2000}
                  max={2100}
                  value={newYear}
                  disabled={pending}
                  onChange={(event) =>
                    setNewYear(
                      event.target.value
                    )
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-name">
                  Championship name
                </Label>

                <Input
                  id="new-name"
                  value={newName}
                  maxLength={120}
                  disabled={pending}
                  onChange={(event) =>
                    setNewName(
                      event.target.value
                    )
                  }
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() =>
                  setCreating(false)
                }
              >
                Cancel
              </Button>

              <Button
                type="button"
                disabled={pending}
                onClick={createEdition}
              >
                Create draft
              </Button>
            </div>
          </div>
        )}

        <div className="divide-y">
          {settings.editions.map((edition) => (
            <button
              key={edition.id}
              type="button"
              disabled={pending}
              aria-pressed={
                selectedId === edition.id
              }
              onClick={() =>
                selectEdition(edition)
              }
              className={cn(
                "flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-muted/50",
                selectedId === edition.id &&
                  "bg-muted/60"
              )}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {edition.name}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  {
                    CHAMPIONSHIP_STATUS_LABELS[
                      edition.status
                    ]
                  }
                </p>
              </div>

              {edition.isCurrent && (
                <span className="shrink-0 rounded-full border px-2 py-1 text-xs font-medium">
                  Current
                </span>
              )}
            </button>
          ))}

          {settings.editions.length === 0 && (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No championship editions found.
            </p>
          )}
        </div>
      </div>

      {/* Edition configuration */}
      {selectedEdition && form && (
        <div className="space-y-5 rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 font-semibold">
                <CalendarDays className="size-4" />
                {selectedEdition.year} configuration
              </h3>

              <p className="mt-1 text-xs text-muted-foreground">
                Version {selectedEdition.version}
                {" · "}
                Updated{" "}
                {formatChampionshipTimestamp(
                  selectedEdition.updatedAt
                )}
              </p>
            </div>

            {canEdit && !editing && (
              <Button
                type="button"
                variant="outline"
                disabled={pending || creating}
                onClick={() =>
                  setEditing(true)
                }
              >
                Edit settings
              </Button>
            )}
          </div>

          <fieldset
            disabled={
              !editing ||
              pending ||
              !canEdit ||
              conflict
            }
            className="space-y-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edition-year">
                  Championship year
                </Label>

                <Input
                  id="edition-year"
                  value={selectedEdition.year}
                  disabled
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edition-status">
                  Championship status
                </Label>

                <select
                  id="edition-status"
                  className={selectClassName}
                  value={form.status}
                  onChange={(event) => {
                    const status =
                      event.target
                        .value as ChampionshipStatus;

                    setForm((previous) =>
                      previous
                        ? {
                            ...previous,
                            status,
                            registrationEnabled:
                              status ===
                              "REGISTRATION_OPEN"
                                ? previous.registrationEnabled
                                : false,
                          }
                        : previous
                    );
                  }}
                >
                  {CHAMPIONSHIP_STATUS_TRANSITIONS[
                    selectedEdition.status
                  ]
                    .filter(
                      (status) =>
                        !selectedEdition.isCurrent ||
                        status !== "ARCHIVED"
                    )
                    .map((status) => (
                      <option
                        key={status}
                        value={status}
                      >
                        {
                          CHAMPIONSHIP_STATUS_LABELS[
                            status
                          ]
                        }
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edition-name">
                Championship name
              </Label>

              <Input
                id="edition-name"
                value={form.name}
                maxLength={120}
                onChange={(event) =>
                  updateField(
                    "name",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="registration-opens">
                  Registration opens
                </Label>

                <Input
                  id="registration-opens"
                  type="datetime-local"
                  step={1}
                  value={form.opensAt}
                  onChange={(event) =>
                    updateField(
                      "opensAt",
                      event.target.value
                    )
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="registration-closes">
                  Registration closes
                </Label>

                <Input
                  id="registration-closes"
                  type="datetime-local"
                  step={1}
                  value={form.closesAt}
                  onChange={(event) =>
                    updateField(
                      "closesAt",
                      event.target.value
                    )
                  }
                />
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              All registration dates use
              Africa/Lagos (WAT).
            </p>

            <label className="flex items-start gap-3 rounded-lg border p-4">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-primary"
                checked={
                  form.registrationEnabled
                }
                disabled={
                  form.status !==
                  "REGISTRATION_OPEN"
                }
                onChange={(event) =>
                  updateField(
                    "registrationEnabled",
                    event.target.checked
                  )
                }
              />

              <span>
                <span className="block text-sm font-medium">
                  Enable participant registration
                </span>

                <span className="mt-1 block text-xs text-muted-foreground">
                  Registration must also be
                  within the configured period.
                </span>
              </span>
            </label>

            {!selectedEdition.isCurrent && (
              <label className="flex items-start gap-3 rounded-lg border p-4">
                <input
                  type="checkbox"
                  className="mt-1 size-4 accent-primary"
                  checked={form.makeCurrent}
                  disabled={
                    form.status === "ARCHIVED"
                  }
                  onChange={(event) =>
                    updateField(
                      "makeCurrent",
                      event.target.checked
                    )
                  }
                />

                <span>
                  <span className="block text-sm font-medium">
                    Make this the current edition
                  </span>

                  <span className="mt-1 block text-xs text-muted-foreground">
                    The previous edition will
                    stop accepting new registrations.
                    Its existing records will be preserved.
                  </span>
                </span>
              </label>
            )}
          </fieldset>

          {editing && (
            <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => {
                  setForm(
                    createEditionForm(
                      selectedEdition
                    )
                  );

                  setEditing(false);
                  setError(null);
                }}
              >
                Cancel
              </Button>

              <Button
                type="button"
                disabled={
                  pending || conflict
                }
                onClick={saveEdition}
              >
                <Save className="mr-2 size-4" />

                {pending
                  ? "Saving..."
                  : "Save changes"}
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}