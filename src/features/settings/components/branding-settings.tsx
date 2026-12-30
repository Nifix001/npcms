"use client";

import { useRef, useState } from "react";

import { useRouter } from "next/navigation";

import {
  Palette,
  Save,
  RotateCcw,
  ShieldCheck,
  CreditCard,
  FileText,
  Loader2,
} from "lucide-react";

import { toast } from "sonner";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  brandingSettingsSchema,
} from "../schemas/branding-settings.schema";

import {
  getBrandingSettingsAction,
  updateBrandingSettingsAction,
} from "../actions/branding-settings.actions";

import {
  DEFAULT_BRANDING_SETTINGS,
  type BrandingSettings as BrandingValues,
  type BrandingSettingsRecord,
} from "../types/branding-settings.types";

interface BrandingSettingsProps {
  record: BrandingSettingsRecord;
}

export function BrandingSettings({
  record,
}: BrandingSettingsProps) {
  const router = useRouter();

  const [current, setCurrent] =
    useState(record);

  const [values, setValues] =
    useState<BrandingValues>(
      record.settings
    );

  const [busy, setBusy] = useState(false);

  const [conflict, setConflict] =
    useState(false);

  const lock = useRef(false);

  const pendingRequest = useRef<{
    id: string;
    payload: string;
  } | null>(null);

  const changed =
    JSON.stringify(values) !==
    JSON.stringify(current.settings);

  const editable =
    current.canManage && !busy;

  function updateField<
    K extends keyof BrandingValues
  >(
    field: K,
    value: BrandingValues[K]
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function reload() {
    if (lock.current) return;

    lock.current = true;
    setBusy(true);

    try {
      const result =
        await getBrandingSettingsAction();

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setCurrent(result.data);
      setValues(result.data.settings);
      setConflict(false);

      pendingRequest.current = null;

      router.refresh();
    } catch {
      toast.error(
        "Unable to refresh branding settings."
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function save() {
    if (
      lock.current ||
      !current.canManage ||
      !changed ||
      conflict
    ) {
      return;
    }

    const parsed =
      brandingSettingsSchema.safeParse(values);

    if (!parsed.success) {
      toast.error(
        parsed.error.issues[0]?.message ??
          "Invalid branding settings."
      );

      return;
    }

    if (
      !window.confirm(
        "Apply these branding settings to future card previews and prints?"
      )
    ) {
      return;
    }

    const payload = JSON.stringify({
      expectedVersion: current.version,
      settings: parsed.data,
    });

    if (
      pendingRequest.current?.payload !==
      payload
    ) {
      pendingRequest.current = {
        id: crypto.randomUUID(),
        payload,
      };
    }

    lock.current = true;
    setBusy(true);

    try {
      const result =
        await updateBrandingSettingsAction({
          requestId:
            pendingRequest.current.id,

          expectedVersion: current.version,

          settings: parsed.data,
        });

      if (!result.success) {
        if (result.code === "CONFLICT") {
          setConflict(true);
        }

        toast.error(result.error);
        return;
      }

      setCurrent(result.data);
      setValues(result.data.settings);

      pendingRequest.current = null;

      toast.success(
        "Branding settings updated."
      );

      router.refresh();
    } catch {
      toast.error(
        "Unable to save branding settings."
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-none">
        <CardContent className="space-y-6 p-6">
          <div className="flex items-start gap-3">
            <Palette className="mt-1 size-5 text-primary" />

            <div>
              <h2 className="text-lg font-semibold">
                Branding and ID Card Settings
              </h2>

              <p className="text-sm text-muted-foreground">
                Configure official championship
                presentation.
              </p>
            </div>
          </div>

          {!current.canManage && (
            <div className="rounded-lg border bg-muted/30 p-3 text-sm">
              You have read-only access.
            </div>
          )}

          {conflict && (
            <div className="space-y-3 rounded-lg border border-amber-500/30 p-4">
              <p className="text-sm">
                Another administrator has updated
                these settings. Reload before saving.
              </p>

              <Button
                variant="outline"
                disabled={busy}
                onClick={() => void reload()}
              >
                Reload settings
              </Button>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-5">
              {(
                [
                  ["primaryColor", "Primary colour"],
                  ["secondaryColor", "Secondary colour"],
                ] as const
              ).map(([field, label]) => (
                <div
                  key={field}
                  className="space-y-2"
                >
                  <Label htmlFor={field}>
                    {label}
                  </Label>

                  <div className="flex gap-3">
                    <input
                      type="color"
                      aria-label={label}
                      value={values[field]}
                      disabled={!editable}
                      className="h-10 w-14 rounded border bg-background p-1"
                      onChange={(event) =>
                        updateField(
                          field,
                          event.target.value.toUpperCase()
                        )
                      }
                    />

                    <Input
                      id={field}
                      value={values[field]}
                      maxLength={7}
                      disabled={!editable}
                      onChange={(event) =>
                        updateField(
                          field,
                          event.target.value.toUpperCase()
                        )
                      }
                    />
                  </div>
                </div>
              ))}

              <div className="space-y-2">
                <Label htmlFor="cardHeading">
                  ID card heading
                </Label>

                <Input
                  id="cardHeading"
                  value={values.cardHeading}
                  maxLength={28}
                  disabled={!editable}
                  onChange={(event) =>
                    updateField(
                      "cardHeading",
                      event.target.value.toUpperCase()
                    )
                  }
                />

                <p className="text-xs text-muted-foreground">
                  {values.cardHeading.length}/28
                  characters
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cardFooter">
                  ID card footer
                </Label>

                <Input
                  id="cardFooter"
                  value={values.cardFooter}
                  maxLength={50}
                  disabled={!editable}
                  onChange={(event) =>
                    updateField(
                      "cardFooter",
                      event.target.value.toUpperCase()
                    )
                  }
                />

                <p className="text-xs text-muted-foreground">
                  {values.cardFooter.length}/50
                  characters
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-medium">
                Branding preview
              </h3>

              <div className="overflow-hidden rounded-xl border bg-white text-slate-900">
                <div
                  className="p-5 text-center text-white"
                  style={{
                    backgroundColor:
                      values.primaryColor,
                  }}
                >
                  <p className="font-bold">
                    {values.cardHeading}
                  </p>

                  <p className="mt-1 text-xs">
                    OFFICIAL PARTICIPANT ID
                  </p>
                </div>

                <div className="flex gap-4 p-5">
                  <div className="flex h-24 w-20 shrink-0 items-center justify-center rounded bg-slate-100">
                    <CreditCard className="size-8 text-slate-400" />
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs text-slate-500">
                      PARTICIPANT NAME
                    </p>

                    <p className="font-semibold">
                      SAMPLE PARTICIPANT
                    </p>

                    <p className="text-xs">
                      Registration ID
                    </p>

                    <span
                      className="inline-block rounded px-2 py-1 text-xs text-white"
                      style={{
                        backgroundColor:
                          values.secondaryColor,
                      }}
                    >
                      VERIFIED
                    </span>
                  </div>
                </div>

                <div
                  className="p-3 text-center text-[10px] text-white"
                  style={{
                    backgroundColor:
                      values.primaryColor,
                  }}
                >
                  {values.cardFooter}
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                Illustrative branding preview.
                Not a valid participant ID card.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <p className="text-xs text-muted-foreground">
              Configuration version {current.version}
            </p>

            {current.canManage && (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  disabled={busy || conflict}
                  onClick={() =>
                    setValues({
                      ...DEFAULT_BRANDING_SETTINGS,
                    })
                  }
                >
                  Restore defaults
                </Button>

                <Button
                  variant="outline"
                  disabled={
                    busy || !changed || conflict
                  }
                  onClick={() =>
                    setValues(current.settings)
                  }
                >
                  <RotateCcw className="size-4" />
                  Reset
                </Button>

                <Button
                  disabled={
                    busy || !changed || conflict
                  }
                  onClick={() => void save()}
                >
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Save className="size-4" />
                  )}

                  Save branding
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />

            <h2 className="font-semibold">
              Protected ID Card Policies
            </h2>
          </div>

          {[
            ["Card dimensions", "85.6 × 53.98 mm (CR80)"],
            ["Participant verification", "Mandatory"],
            ["Secure QR verification", "Mandatory"],
            ["Biometric compliance", "Mandatory"],
            ["Card revocation", "Enabled"],
            ["Card validity", "Existing edition expiration policy"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex flex-wrap justify-between gap-2 rounded-lg border p-3 text-sm"
            >
              <span className="text-muted-foreground">
                {label}
              </span>

              <span className="font-medium">
                {value}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center gap-2">
            <FileText className="size-5 text-primary" />

            <h2 className="font-semibold">
              Registration Document Requirements
            </h2>
          </div>

          <p className="text-sm text-muted-foreground">
            Every participant must provide a valid
            passport photograph and signed registration
            form.
          </p>

          <div className="space-y-2">
            {[
              "School Principal",
              "NSSF Sports Coordinator",
              "Hon. Commissioner for Education",
            ].map((signature) => (
              <div
                key={signature}
                className="flex items-center gap-3 rounded-lg border p-3 text-sm"
              >
                <ShieldCheck className="size-4 text-primary" />

                {signature}
              </div>
            ))}
          </div>

          <p className="text-xs text-muted-foreground">
            Required signatures cannot be disabled
            through branding settings.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}