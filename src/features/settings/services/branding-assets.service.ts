import "server-only";

import { cache } from "react";
import { randomUUID } from "node:crypto";

import sharp from "sharp";
import { PDFDocument } from "pdf-lib";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  createPrivilegedClient,
} from "@/lib/supabase/privileged";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  brandingAssetsRecordSchema,
  brandingAssetUploadSchema,
} from "../schemas/branding-assets.schema";

import {
  BRANDING_ASSET_LIMITS,
  type BrandingAssetType,
  type BrandingAssetsRecord,
} from "../types/branding-assets.types";

const BUCKET = "platform-assets";

export const getBrandingAssets = cache(
  async (): Promise<BrandingAssetsRecord> => {
    await authorizeAction(
      PERMISSIONS.SETTINGS_VIEW
    );

    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
      "get_branding_assets"
    );

    if (error) {
      handleDatabaseError(error);
    }

    return brandingAssetsRecordSchema.parse(data);
  }
);

async function validateLogo(
  buffer: Buffer
): Promise<Buffer> {
  try {
    const image = sharp(buffer, {
      limitInputPixels: 4_000_000,
      failOn: "error",
    });

    const metadata = await image.metadata();

    if (
      metadata.format !== "png" ||
      !metadata.width ||
      !metadata.height ||
      (metadata.pages ?? 1) !== 1
    ) {
      throw new Error("Invalid image.");
    }

    return await image
      .resize({
        width: 512,
        height: 512,
        fit: "inside",
        withoutEnlargement: true,
      })
      .png({
        compressionLevel: 9,
      })
      .toBuffer();
  } catch {
    throw new BulkManagementError(
      "Upload a valid PNG logo.",
      "VALIDATION_ERROR"
    );
  }
}

async function validateRegistrationForm(
  buffer: Buffer
): Promise<Buffer> {
  try {
    if (
      buffer.subarray(0, 5).toString("ascii") !==
      "%PDF-"
    ) {
      throw new Error("Invalid PDF.");
    }

    const document = await PDFDocument.load(
      buffer,
      {
        ignoreEncryption: false,
        updateMetadata: false,
        throwOnInvalidObject: true,
      }
    );

    if (
      document.getPageCount() < 1 ||
      document.getPageCount() > 20
    ) {
      throw new Error("Invalid page count.");
    }

    return buffer;
  } catch {
    throw new BulkManagementError(
      "Upload a valid, unencrypted PDF containing 1–20 pages.",
      "VALIDATION_ERROR"
    );
  }
}

export async function uploadBrandingAsset(
  input: unknown
): Promise<BrandingAssetsRecord> {
  const admin = await authorizeAction(
    PERMISSIONS.SETTINGS_UPDATE
  );

  if (admin.role !== "SUPER_ADMIN") {
    throw new BulkManagementError(
      "Only super administrators can upload platform assets.",
      "FORBIDDEN"
    );
  }

  const values =
    brandingAssetUploadSchema.parse(input);

  const limits =
    BRANDING_ASSET_LIMITS[values.assetType];

  const original = Buffer.from(
    await values.file.arrayBuffer()
  );

  const validated =
    values.assetType === "LOGO"
      ? await validateLogo(original)
      : await validateRegistrationForm(original);

  if (
    validated.length === 0 ||
    validated.length > limits.maxBytes
  ) {
    throw new BulkManagementError(
      "The processed asset exceeds the size limit.",
      "VALIDATION_ERROR"
    );
  }

  const objectPath =
    `${limits.directory}/${randomUUID()}.${limits.extension}`;

  // Recheck authorization before privileged storage access.

  const currentAdmin = await authorizeAction(
    PERMISSIONS.SETTINGS_UPDATE
  );

  if (
    currentAdmin.id !== admin.id ||
    currentAdmin.role !== "SUPER_ADMIN"
  ) {
    throw new BulkManagementError(
      "Administrator access changed.",
      "FORBIDDEN"
    );
  }

  const privileged = createPrivilegedClient();

  const { error: uploadError } =
    await privileged.storage
      .from(BUCKET)
      .upload(objectPath, validated, {
        contentType: limits.contentType,
        upsert: false,
        cacheControl: "60",
      });

  if (uploadError) {
    throw new BulkManagementError(
      "Unable to upload the platform asset.",
      "INTERNAL_ERROR"
    );
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "publish_branding_asset",
    {
      p_request_id: values.requestId,
      p_expected_version: values.expectedVersion,
      p_asset_type: values.assetType,
      p_object_path: objectPath,
    }
  );

  if (error) {
    // Do not automatically delete the object.
    // A network failure may occur after publication commits.

    console.error(
      "[NPCMS_SETTINGS] Asset publication failed."
    );

    handleDatabaseError(error);
  }

  return brandingAssetsRecordSchema.parse(data);
}

export async function downloadBrandingAsset(
  assetType: BrandingAssetType
): Promise<Blob | null> {
  const record = await getBrandingAssets();

  const path =
    assetType === "LOGO"
      ? record.settings.logoPath
      : record.settings.registrationFormPath;

  if (!path) {
    return null;
  }

  const supabase = await createClient();

  const { data, error } =
    await supabase.storage
      .from(BUCKET)
      .download(path);

  if (error || !data) {
    throw new BulkManagementError(
      "Unable to retrieve the platform asset.",
      "INTERNAL_ERROR"
    );
  }

  return data;
}