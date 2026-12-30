"use client";

import { useRef, useState } from "react";

import { useRouter } from "next/navigation";

import {
  FileText,
  ImageIcon,
  Upload,
  Download,
  Loader2,
  RefreshCw,
} from "lucide-react";

import { toast } from "sonner";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  uploadBrandingAssetAction,
  getBrandingAssetsAction,
} from "../actions/branding-assets.actions";

import {
  BRANDING_ASSET_LIMITS,
  type BrandingAssetType,
  type BrandingAssetsRecord,
} from "../types/branding-assets.types";
import Link from "next/link";

interface BrandingAssetsProps {
  record: BrandingAssetsRecord;
}

export function BrandingAssets({
  record,
}: BrandingAssetsProps) {
  const router = useRouter();

  const [current, setCurrent] =
    useState(record);

  const [logo, setLogo] =
    useState<File | null>(null);

  const [registrationForm, setRegistrationForm] =
    useState<File | null>(null);

  const [busy, setBusy] =
    useState<BrandingAssetType | "RELOAD" | null>(
      null
    );

  const [conflict, setConflict] =
    useState(false);

  const lock = useRef(false);

  const logoInput =
    useRef<HTMLInputElement>(null);

  const formInput =
    useRef<HTMLInputElement>(null);

  async function reload() {
    if (lock.current) return;

    lock.current = true;
    setBusy("RELOAD");

    try {
      const result =
        await getBrandingAssetsAction();

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setCurrent(result.data);
      setConflict(false);

      router.refresh();
    } catch {
      toast.error("Unable to refresh assets.");
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }

  async function upload(
    assetType: BrandingAssetType
  ) {
    if (
      lock.current ||
      !current.canManage ||
      conflict
    ) {
      return;
    }

    const file =
      assetType === "LOGO"
        ? logo
        : registrationForm;

    if (!file) {
      toast.error("Select a file first.");
      return;
    }

    const limits =
      BRANDING_ASSET_LIMITS[assetType];

    if (
      file.size === 0 ||
      file.size > limits.maxBytes ||
      file.type !== limits.contentType
    ) {
      toast.error("Invalid file type or size.");
      return;
    }

    if (
      !window.confirm(
        "Publish this file as the current official asset?"
      )
    ) {
      return;
    }

    lock.current = true;
    setBusy(assetType);

    try {
      const formData = new FormData();

      formData.set(
        "requestId",
        crypto.randomUUID()
      );

      formData.set(
        "expectedVersion",
        String(current.version)
      );

      formData.set("assetType", assetType);
      formData.set("file", file);

      const result =
        await uploadBrandingAssetAction(
          formData
        );

      if (!result.success) {
        if (result.code === "CONFLICT") {
          setConflict(true);
        }

        toast.error(result.error);
        return;
      }

      setCurrent(result.data);

      if (assetType === "LOGO") {
        setLogo(null);

        if (logoInput.current) {
          logoInput.current.value = "";
        }
      } else {
        setRegistrationForm(null);

        if (formInput.current) {
          formInput.current.value = "";
        }
      }

      toast.success(
        "Official asset published successfully."
      );

      router.refresh();
    } catch {
      toast.error(
        "Upload failed. Refresh before retrying."
      );

      setConflict(true);
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }

  return (
    <Card className="shadow-none">
      <CardContent className="space-y-6 p-6">
        <div>
          <h2 className="text-lg font-semibold">
            Official Branding Assets
          </h2>

          <p className="text-sm text-muted-foreground">
            Manage the championship logo and
            official registration form.
          </p>
        </div>

        {conflict && (
          <div className="space-y-3 rounded-lg border p-4">
            <p className="text-sm">
              Refresh the asset configuration
              before continuing.
            </p>

            <Button
              variant="outline"
              disabled={busy !== null}
              onClick={() => void reload()}
            >
              <RefreshCw className="size-4" />
              Refresh assets
            </Button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-xl border p-4">
            <div className="flex items-center gap-2">
              <ImageIcon className="size-5 text-primary" />

              <h3 className="font-semibold">
                Official logo
              </h3>
            </div>

            <div className="flex h-40 items-center justify-center rounded-lg bg-muted/30">
              {current.settings.logoPath ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={`/api/platform-assets/logo?v=${current.version}`}
                  alt="Official championship logo"
                  className="max-h-32 max-w-40 object-contain"
                />
              ) : (
                <div className="space-y-2 text-center">
                  <ImageIcon className="mx-auto size-10 text-muted-foreground" />

                  <p className="text-sm text-muted-foreground">
                    No official logo uploaded
                  </p>
                </div>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              PNG only. Maximum 1 MB.
            </p>

            {current.canManage && (
              <>
                <Input
                  ref={logoInput}
                  type="file"
                  aria-label="Select official logo"
                  accept="image/png"
                  disabled={
                    busy !== null || conflict
                  }
                  onChange={(event) =>
                    setLogo(
                      event.target.files?.[0] ??
                        null
                    )
                  }
                />

                <Button
                  disabled={
                    !logo ||
                    busy !== null ||
                    conflict
                  }
                  onClick={() =>
                    void upload("LOGO")
                  }
                >
                  {busy === "LOGO" ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Upload className="size-4" />
                  )}

                  {current.settings.logoPath
                    ? "Replace logo"
                    : "Upload logo"}
                </Button>
              </>
            )}
          </div>

          <div className="space-y-4 rounded-xl border p-4">
            <div className="flex items-center gap-2">
              <FileText className="size-5 text-primary" />

              <h3 className="font-semibold">
                Official registration form
              </h3>
            </div>

            <div className="flex h-40 flex-col items-center justify-center gap-3 rounded-lg bg-muted/30">
              <FileText className="size-10 text-muted-foreground" />

              <p className="text-sm">
                {current.settings.registrationFormPath
                  ? "Official template available"
                  : "No template uploaded"}
              </p>

              {current.settings.registrationFormPath && (
                <Link
                  href="/api/platform-assets/registration-form"
                  className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                >
                  <Download className="size-4" />
                  Download template
                </Link>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              PDF only. Maximum 5 MB and 20 pages.
            </p>

            {current.canManage && (
              <>
                <Input
                  ref={formInput}
                  type="file"
                  aria-label="Select registration form"
                  accept="application/pdf"
                  disabled={
                    busy !== null || conflict
                  }
                  onChange={(event) =>
                    setRegistrationForm(
                      event.target.files?.[0] ??
                        null
                    )
                  }
                />

                <Button
                  disabled={
                    !registrationForm ||
                    busy !== null ||
                    conflict
                  }
                  onClick={() =>
                    void upload(
                      "REGISTRATION_FORM"
                    )
                  }
                >
                  {busy === "REGISTRATION_FORM" ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Upload className="size-4" />
                  )}

                  {current.settings.registrationFormPath
                    ? "Replace template"
                    : "Upload template"}
                </Button>
              </>
            )}
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Asset configuration version {current.version}.
          Previous assets are retained in storage.
        </p>
      </CardContent>
    </Card>
  );
}