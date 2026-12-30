export type BrandingAssetType =
  | "LOGO"
  | "REGISTRATION_FORM";

export interface BrandingAssets {
  logoPath: string | null;
  registrationFormPath: string | null;
}

export interface BrandingAssetsRecord {
  key: "branding_assets";
  settings: BrandingAssets;
  version: number;
  updatedAt: string;
  canManage: boolean;
}

export const BRANDING_ASSET_LIMITS = {
  LOGO: {
    maxBytes: 1024 * 1024,
    contentType: "image/png",
    extension: "png",
    directory: "logos",
  },

  REGISTRATION_FORM: {
    maxBytes: 5 * 1024 * 1024,
    contentType: "application/pdf",
    extension: "pdf",
    directory: "registration-forms",
  },
} as const;