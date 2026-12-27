import "server-only";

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
  idCardPrintRequestSchema,
} from "../schemas/id-card-print.schema";

import {
  createIdCardPdfFileName,
} from "../utils/id-card-print-layout";

import {
  ID_CARD_PRINT_CONFIG,
} from "../constants/id-card-print.constants";

import type {
  IdCardPdfResult,
} from "../types/id-card-print.types";

export async function prepareIdCardPdf(
  input: unknown
): Promise<IdCardPdfResult> {
  const {
    cardId,
    format,
  } = idCardPrintRequestSchema.parse(
    input
  );

  const access =
    await authorizeIdCardAccess(
      "GENERATE"
    );

  // Reuse the secure rendering service.
  // This checks state scope, card status,
  // eligibility and private image access.

  const data =
    await getIdCardRenderData({
      cardId,
    });

  let bytes: Uint8Array;

  try {
    bytes = await generateIdCardPdf(
      data,
      format
    );
  } catch {
    throw new BulkManagementError(
      "The printable card could not be generated. Check participant details and card layout.",
      "INTERNAL_ERROR"
    );
  }

  if (
    bytes.byteLength === 0 ||
    bytes.byteLength >
      ID_CARD_PRINT_CONFIG.MAX_PDF_BYTES
  ) {
    throw new BulkManagementError(
      "The generated card exceeds the allowed file size.",
      "INTERNAL_ERROR"
    );
  }

  // Recheck authorization and eligibility
  // transactionally before releasing the PDF.

  const privileged =
    createPrivilegedClient();

  const {
    data: auditEventId,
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

  if (!auditEventId) {
    throw new BulkManagementError(
      "The card print request could not be recorded.",
      "INTERNAL_ERROR"
    );
  }

  return {
    bytes,

    fileName: createIdCardPdfFileName(
      data.cardNumber,
      format
    ),

    contentType: "application/pdf",

    auditEventId,
  };
}