import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  pdfExportRequestSchema,
} from "@/features/exports/schemas/pdf-export.schema";

import {
  getPdfExportData,
} from "@/features/exports/services/pdf-export-data.service";

import {
  generatePdfExport,
} from "@/features/exports/services/pdf-export-file.service";

import {
  PDF_EXPORT_LIMITS,
} from "@/features/exports/constants/pdf-export.constants";

export const maxDuration = 60;

const ERROR_STATUS = {
  UNAUTHENTICATED: 401,

  FORBIDDEN: 403,

  VALIDATION_ERROR: 400,

  NOT_FOUND: 404,

  CONFLICT: 409,

  INTERNAL_ERROR: 500,
} as const;

function errorResponse(
  message: string,
  status: number
) {
  return NextResponse.json(
    {
      success: false,

      error: message,
    },
    {
      status,

      headers: {
        "Cache-Control":
          "private, no-store",
      },
    }
  );
}

export async function POST(
  request: NextRequest
) {
  try {
    const origin =
      request.headers.get("origin");

    if (
      !origin ||
      origin !== request.nextUrl.origin
    ) {
      return errorResponse(
        "Invalid request origin.",
        403
      );
    }

    await authorizeAction(
      PERMISSIONS.EXPORTS_CREATE
    );

    const contentType =
      request.headers.get(
        "content-type"
      ) ?? "";

    if (
      !contentType
        .toLowerCase()
        .startsWith("application/json")
    ) {
      return errorResponse(
        "Unsupported request content type.",
        415
      );
    }

    if (!request.body) {
      return errorResponse(
        "Missing PDF export request.",
        400
      );
    }

    const reader =
      request.body.getReader();

    const chunks: Uint8Array[] = [];

    let receivedBytes = 0;

    while (true) {
      const { done, value } =
        await reader.read();

      if (done) {
        break;
      }

      receivedBytes += value.byteLength;

      if (
        receivedBytes >
        PDF_EXPORT_LIMITS.MAX_REQUEST_BYTES
      ) {
        await reader.cancel();

        return errorResponse(
          "PDF export request is too large.",
          413
        );
      }

      chunks.push(value);
    }

    let body: unknown;

    try {
      body = JSON.parse(
        Buffer.concat(chunks)
          .toString("utf-8")
      );
    } catch {
      return errorResponse(
        "Invalid JSON request.",
        400
      );
    }

    const payload =
      pdfExportRequestSchema.parse(
        body
      );

    const dataset =
      await getPdfExportData(
        payload
      );

    const file =
      await generatePdfExport(
        dataset,

        payload.orientation,

        payload.configuration.reportType
      );

    return new Response(
      new Uint8Array(file.buffer),

      {
        status: 200,

        headers: {
          "Content-Type":
            file.contentType,

          "Content-Disposition":
            `attachment; filename="${file.fileName}"`,

          "Content-Length":
            String(file.buffer.byteLength),

          "Cache-Control":
            "private, no-store, max-age=0",

          "X-Content-Type-Options":
            "nosniff",

          "X-Export-Record-Count":
            String(file.totalRecords),
        },
      }
    );
  } catch (error) {
    const result =
      handleBulkActionError<never>(
        error
      );

    if (!result.success) {
      return errorResponse(
        result.error,

        ERROR_STATUS[result.code] ??
          500
      );
    }

    return errorResponse(
      "PDF report generation failed.",
      500
    );
  }
}