import {
  ID_CARD_PRINT_CONFIG,
} from "../constants/id-card-print.constants";

import type {
  IdCardPrintFormat,
  IdCardPrintPosition,
} from "../types/id-card-print.types";

export function mmToPoints(
  millimetres: number
): number {
  if (
    !Number.isFinite(millimetres) ||
    millimetres < 0
  ) {
    throw new Error(
      "Invalid millimetre measurement."
    );
  }

  return (
    (millimetres /
      ID_CARD_PRINT_CONFIG.MM_PER_INCH) *
    ID_CARD_PRINT_CONFIG.POINTS_PER_INCH
  );
}

export const CARD_WIDTH = mmToPoints(
  ID_CARD_PRINT_CONFIG.CARD_WIDTH_MM
);

export const CARD_HEIGHT = mmToPoints(
  ID_CARD_PRINT_CONFIG.CARD_HEIGHT_MM
);

export const A4_WIDTH = mmToPoints(
  ID_CARD_PRINT_CONFIG.A4_WIDTH_MM
);

export const A4_HEIGHT = mmToPoints(
  ID_CARD_PRINT_CONFIG.A4_HEIGHT_MM
);

export function getA4CardPositions(): {
  front: IdCardPrintPosition;

  back: IdCardPrintPosition;
} {
  const x =
    (A4_WIDTH - CARD_WIDTH) / 2;

  return {
    front: {
      x,

      y:
        A4_HEIGHT -
        mmToPoints(45) -
        CARD_HEIGHT,

      width: CARD_WIDTH,

      height: CARD_HEIGHT,
    },

    back: {
      x,

      y:
        A4_HEIGHT -
        mmToPoints(125) -
        CARD_HEIGHT,

      width: CARD_WIDTH,

      height: CARD_HEIGHT,
    },
  };
}

export function createIdCardPdfFileName(
  cardNumber: string,

  format: IdCardPrintFormat
): string {
  const safeCardNumber = cardNumber
    .replace(/[^A-Za-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);

  return `${safeCardNumber}-${format}.pdf`;
}