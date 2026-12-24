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
  participantExportRequestSchema,
} from "@/features/exports/schemas/participant-export.schema";

import {
  getParticipantExportData,
} from "@/features/exports/services/participant-export-data.service";

import {
  generateParticipantExcel,
} from "@/features/exports/services/participant-excel.service";

import {
  generateParticipantCsv,
} from "@/features/exports/services/participant-csv.service";

import {
  PARTICIPANT_EXPORT_LIMITS,
} from "@/features/exports/constants/participant-export.constants";


export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const maxDuration = 60;


const MAX_REQUEST_BYTES =
  32 * 1024;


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
    // Reject cross-origin browser requests.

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

    await authorizeAction(
      PERMISSIONS.PARTICIPANTS_VIEW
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

    const contentLength = Number(
      request.headers.get(
        "content-length"
      ) ?? 0
    );

    if (
      contentLength > MAX_REQUEST_BYTES
    ) {
      return errorResponse(
        "Export request is too large.",
        413
      );
    }

    if (!request.body) {
      return errorResponse(
        "Missing export request.",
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
        receivedBytes > MAX_REQUEST_BYTES
      ) {
        await reader.cancel();

        return errorResponse(
          "Export request is too large.",
          413
        );
      }

      chunks.push(value);
    }

    const rawBody =
      Buffer.concat(chunks)
        .toString("utf-8");

    let body: unknown;

    try {
      body = JSON.parse(rawBody);
    } catch {
      return errorResponse(
        "Invalid JSON request.",
        400
      );
    }

    const payload =
      participantExportRequestSchema.parse(
        body
      );

    const dataset =
      await getParticipantExportData(
        payload
      );

    const file =
      payload.configuration.fileFormat === "XLSX"
        ? await generateParticipantExcel(
            dataset,
            payload
          )
        : generateParticipantCsv(
            dataset,
            payload
          );

    if (
      file.buffer.byteLength >
      PARTICIPANT_EXPORT_LIMITS.MAX_FILE_SIZE_BYTES
    ) {
      return errorResponse(
        "The generated report is too large for a direct download. Narrow your report filters.",
        413
      );
    }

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
      "Report generation failed.",
      500
    );
  }
}