import {
  BULK_ID_CARD_LIMITS,
} from "../constants/bulk-id-card.constants";

import {
  A4_WIDTH,
  A4_HEIGHT,
  CARD_WIDTH,
  CARD_HEIGHT,
  mmToPoints,
} from "./id-card-print-layout";

import type {
  IdCardPrintPosition,
} from "../types/id-card-print.types";

export function chunkItems<T>(
  items: readonly T[],
  size: number
): T[][] {
  if (
    !Number.isInteger(size) ||
    size < 1
  ) {
    throw new Error(
      "Invalid batch size."
    );
  }

  const chunks: T[][] = [];

  for (
    let index = 0;
    index < items.length;
    index += size
  ) {
    chunks.push(
      items.slice(
        index,
        index + size
      )
    );
  }

  return chunks;
}

export function getBulkA4CardPosition(
  index: number,
  side: "FRONT" | "BACK"
): IdCardPrintPosition {
  const columns =
    BULK_ID_CARD_LIMITS.A4_COLUMNS;

  const rows =
    BULK_ID_CARD_LIMITS.A4_ROWS;

  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= columns * rows
  ) {
    throw new Error(
      "Invalid card position."
    );
  }

  const row = Math.floor(
    index / columns
  );

  const originalColumn =
    index % columns;

  const column =
    side === "BACK"
      ? columns - 1 - originalColumn
      : originalColumn;

  const horizontalGap = mmToPoints(
    BULK_ID_CARD_LIMITS
      .A4_HORIZONTAL_GAP_MM
  );

  const verticalGap = mmToPoints(
    BULK_ID_CARD_LIMITS
      .A4_VERTICAL_GAP_MM
  );

  const totalWidth =
    columns * CARD_WIDTH +
    (columns - 1) * horizontalGap;

  const leftMargin =
    (A4_WIDTH - totalWidth) / 2;

  const topMargin = mmToPoints(
    BULK_ID_CARD_LIMITS.A4_TOP_MARGIN_MM
  );

  return {
    x:
      leftMargin +
      column *
        (CARD_WIDTH + horizontalGap),

    y:
      A4_HEIGHT -
      topMargin -
      CARD_HEIGHT -
      row *
        (CARD_HEIGHT + verticalGap),

    width: CARD_WIDTH,

    height: CARD_HEIGHT,
  };
}

export function getBulkPrintPageCount(
  cardCount: number,
  format: "CR80" | "A4"
): number {
  if (
    !Number.isInteger(cardCount) ||
    cardCount < 0
  ) {
    throw new Error(
      "Invalid card count."
    );
  }

  if (format === "CR80") {
    return cardCount * 2;
  }

  return Math.ceil(
    cardCount /
      BULK_ID_CARD_LIMITS.MAX_CARDS_PER_PDF
  ) * 2;
}

export function createBulkIdCardFileName(
  format: "CR80" | "A4",
  batchNumber?: number
): string {
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-");

  const batch = batchNumber
    ? `-batch-${String(batchNumber).padStart(2, "0")}`
    : "";

  return `NPCMS-ID-CARDS-${format}${batch}-${timestamp}.pdf`;
}