import type {
  BrandingSettings,
} from "@/features/settings/types/branding-settings.types";

export interface IdCardRenderData {
  cardId: string;
  cardNumber: string;
  participantId: string;
  registrationId: string;

  participantName: string;
  schoolName: string;
  stateName: string;

  sports: string[];

  editionName: string;
  editionYear: number;

  passportDataUrl: string;
  qrCodeDataUrl: string;

  version: number;
  issuedAt: string;
  expiresAt: string;

  status: "ACTIVE";

  branding?: BrandingSettings;
}

export type IdCardSide = "FRONT" | "BACK";

export interface IdCardPreviewProps {
  data: IdCardRenderData;
  side: IdCardSide;
}