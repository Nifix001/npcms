import "server-only";

import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFPage,
} from "pdf-lib";

import {
  createPrivilegedClient,
} from "@/lib/supabase/privileged";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  authorizeIdCardAccess,
} from "./id-card-authorization.service";

import {
  getIdCardRenderData,
} from "./id-card-render.service";

import {
  generateIdCardPdf,
} from "./id-card-pdf.service";

import {
  bulkIdCardPrintRequestSchema,
} from "../schemas/bulk-id-card.schema";

import {
  getBulkA4CardPosition,
  createBulkIdCardFileName,
} from "../utils/bulk-id-card-layout";

import {
  A4_WIDTH,
  A4_HEIGHT,
  mmToPoints,
} from "../utils/id-card-print-layout";

import {
  BULK_ID_CARD_LIMITS,
} from "../constants/bulk-id-card.constants";

import type {
  IdCardPrintPosition,
} from "../types/id-card-print.types";

import type {
  BulkIdCardPdfResult,
} from "../types/bulk-id-card.types";

function drawCuttingGuides(
  page: PDFPage,
  position: IdCardPrintPosition
) {
  const {
    x,
    y,
    width,
    height,
  } = position;

  const gap = mmToPoints(0.5);

  const length = mmToPoints(2);

  const color = rgb(
    0.45,
    0.45,
    0.45
  );

  const corners = [
    {
      x,
      y,
      dx: -1,
      dy: -1,
    },

    {
      x: x + width,
      y,
      dx: 1,
      dy: -1,
    },

    {
      x,
      y: y + height,
      dx: -1,
      dy: 1,
    },

    {
      x: x + width,
      y: y + height,
      dx: 1,
      dy: 1,
    },
  ];

  for (const corner of corners) {
    page.drawLine({
      start: {
        x:
          corner.x +
          corner.dx * gap,

        y: corner.y,
      },

      end: {
        x:
          corner.x +
          corner.dx *
            (gap + length),

        y: corner.y,
      },

      thickness: 0.4,

      color,
    });

    page.drawLine({
      start: {
        x: corner.x,

        y:
          corner.y +
          corner.dy * gap,
      },

      end: {
        x: corner.x,

        y:
          corner.y +
          corner.dy *
            (gap + length),
      },

      thickness: 0.4,

      color,
    });
  }
}

export async function prepareBulkIdCardPdf(
  input: unknown
): Promise<BulkIdCardPdfResult> {
  const {
    cardIds,
    format,
  } =
    bulkIdCardPrintRequestSchema.parse(
      input
    );

  const access =
    await authorizeIdCardAccess(
      "GENERATE"
    );

  const output =
    await PDFDocument.create();

  output.setTitle(
    "NPCMS Bulk Participant ID Cards"
  );

  output.setAuthor("NPCMS");

  const font = await output.embedFont(
    StandardFonts.Helvetica
  );

  const bold = await output.embedFont(
    StandardFonts.HelveticaBold
  );

  let frontSheet: PDFPage | undefined;

  let backSheet: PDFPage | undefined;

  if (format === "A4") {
    frontSheet = output.addPage([
      A4_WIDTH,
      A4_HEIGHT,
    ]);

    backSheet = output.addPage([
      A4_WIDTH,
      A4_HEIGHT,
    ]);

    for (const [
      page,
      title,
    ] of [
      [
        frontSheet,
        "NPCMS PARTICIPANT ID CARDS - FRONT",
      ],

      [
        backSheet,
        "NPCMS PARTICIPANT ID CARDS - BACK",
      ],
    ] as const) {
      page.drawText(title, {
        x: mmToPoints(15),

        y:
          A4_HEIGHT -
          mmToPoints(10),

        font: bold,

        size: 11,

        color: rgb(
          0.08,
          0.32,
          0.17
        ),
      });

      page.drawText(
        "Actual size 100% | A4 portrait | Long-edge duplex",
        {
          x: mmToPoints(15),

          y:
            A4_HEIGHT -
            mmToPoints(17),

          font,

          size: 8,
        }
      );
    }
  }

  // Process sequentially to limit
  // server memory consumption.

  for (
    let index = 0;
    index < cardIds.length;
    index++
  ) {
    const cardId =
      cardIds[index];

    const data =
      await getIdCardRenderData({
        cardId,
      });

    let individualBytes:
      Uint8Array;

    try {
      individualBytes =
        await generateIdCardPdf(
          data,
          "CR80"
        );
    } catch {
      throw new BulkManagementError(
        `Card ${index + 1} could not be rendered. Try printing that card individually.`,
        "CONFLICT"
      );
    }

    const individualPdf =
      await PDFDocument.load(
        individualBytes
      );

    if (
      individualPdf.getPageCount()
        !== 2
    ) {
      throw new BulkManagementError(
        "Invalid individual card PDF.",
        "INTERNAL_ERROR"
      );
    }

    if (format === "CR80") {
      const pages =
        await output.copyPages(
          individualPdf,
          [0, 1]
        );

      for (const page of pages) {
        output.addPage(page);
      }
    } else {
      if (
        !frontSheet ||
        !backSheet
      ) {
        throw new BulkManagementError(
          "Bulk print layout is unavailable.",
          "INTERNAL_ERROR"
        );
      }

      const [
        front,
        back,
      ] = await output.embedPdf(
        individualBytes,
        [0, 1]
      );

      const frontPosition =
        getBulkA4CardPosition(
          index,
          "FRONT"
        );

      const backPosition =
        getBulkA4CardPosition(
          index,
          "BACK"
        );

      frontSheet.drawPage(
        front,
        frontPosition
      );

      backSheet.drawPage(
        back,
        backPosition
      );

      drawCuttingGuides(
        frontSheet,
        frontPosition
      );

      drawCuttingGuides(
        backSheet,
        backPosition
      );
    }
  }

  const bytes =
    await output.save();

  if (
    bytes.byteLength === 0 ||
    bytes.byteLength >
      BULK_ID_CARD_LIMITS.MAX_PDF_BYTES
  ) {
    throw new BulkManagementError(
      "Bulk PDF exceeds the file size limit. Select fewer cards.",
      "CONFLICT"
    );
  }

  // Recheck authorization and eligibility
  // before returning the generated file.

  const privileged =
    createPrivilegedClient();

  for (const cardId of cardIds) {
    const {
      data: eventId,
      error,
    } = await privileged.rpc(
      "record_id_card_print_request",
      {
        p_card_id: cardId,

        p_actor_id: access.adminId,

        p_format: format,
      }
    );

    if (error) {
      handleDatabaseError(error);
    }

    if (!eventId) {
      throw new BulkManagementError(
        "A card print request could not be recorded.",
        "INTERNAL_ERROR"
      );
    }
  }

  return {
    bytes,

    fileName:
      createBulkIdCardFileName(
        format
      ),

    cardCount:
      cardIds.length,
  };
}