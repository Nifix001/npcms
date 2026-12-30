export interface BrandingSettings {
  primaryColor: string;
  secondaryColor: string;
  cardHeading: string;
  cardFooter: string;
}

export interface BrandingSettingsRecord {
  key: "branding";
  settings: BrandingSettings;
  version: number;
  updatedAt: string;
  canManage: boolean;
}

export interface UpdateBrandingSettingsInput {
  requestId: string;
  expectedVersion: number;
  settings: BrandingSettings;
}

export const DEFAULT_BRANDING_SETTINGS: BrandingSettings = {
  primaryColor: "#14532D",
  secondaryColor: "#166534",
  cardHeading: "NATIONAL PRINCIPAL CUP",
  cardFooter:
    "NATIONAL PRINCIPAL CUP MANAGEMENT SYSTEM",
};