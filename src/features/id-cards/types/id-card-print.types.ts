import type {
  ID_CARD_PRINT_FORMATS,
} from "../constants/id-card-print.constants";

export type IdCardPrintFormat =
  (typeof ID_CARD_PRINT_FORMATS)[number];

export interface IdCardPrintRequest {
  cardId: string;

  format: IdCardPrintFormat;
}

export interface IdCardPdfResult {
  bytes: Uint8Array;

  fileName: string;

  contentType: "application/pdf";

  auditEventId: string;
}

export interface IdCardPrintPosition {
  x: number;

  y: number;

  width: number;

  height: number;
}