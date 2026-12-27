import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  prepareBulkIdCardPdf,
} from "@/features/id-cards/services/bulk-id-card-pdf.service";

import {
  BULK_ID_CARD_LIMITS,
} from "@/features/id-cards/constants/bulk-id-card.constants";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

export const maxDuration = 60;

const PRIVATE_HEADERS = {
  "Cache-Control":
    "private, no-store, max-age=0",

  "X-Content-Type-Options":
    "nosniff",

  "Referrer-Policy":
    "no-referrer",

  "Cross-Origin-Resource-Policy":
    "same-origin",
};

function errorResponse(
  message: string,
  status: number
) {
  return NextResponse.json(
    {
      error: message,
    },
    {
      status,

      headers: PRIVATE_HEADERS,
    }
  );
}

export async function POST(
  request: NextRequest
) {
  try {
    const configuredOrigin =
      process.env.NPCMS_PUBLIC_APP_URL;

    if (!configuredOrigin) {
      return errorResponse(
        "Bulk printing configuration is unavailable.",
        500
      );
    }

    if (
      request.headers.get("origin") !==
      new URL(configuredOrigin).origin
    ) {
      return errorResponse(
        "Invalid request origin.",
        403
      );
    }

    const contentType =
      request.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase();

    if (
      contentType !==
      "application/json"
    ) {
      return errorResponse(
        "Invalid request content type.",
        415
      );
    }

    const maxBytes =
      BULK_ID_CARD_LIMITS
        .MAX_REQUEST_BYTES;

    if (
      Number(
        request.headers.get(
          "content-length"
        ) ?? 0
      ) > maxBytes
    ) {
      return errorResponse(
        "Request is too large.",
        413
      );
    }

    const reader =
      request.body?.getReader();

    if (!reader) {
      return errorResponse(
        "Missing request body.",
        400
      );
    }

    const chunks:
      Uint8Array[] = [];

    let totalBytes = 0;

    try {
      while (true) {
        const {
          done,
          value,
        } = await reader.read();

        if (done) break;

        totalBytes +=
          value.byteLength;

        if (
          totalBytes > maxBytes
        ) {
          await reader.cancel();

          return errorResponse(
            "Request is too large.",
            413
          );
        }

        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }

    let input: unknown;

    try {
      input = JSON.parse(
        Buffer.concat(chunks)
          .toString("utf8")
      );
    } catch {
      return errorResponse(
        "Invalid JSON request.",
        400
      );
    }

    const result =
      await prepareBulkIdCardPdf(
        input
      );

    const body =
      new ArrayBuffer(
        result.bytes.byteLength
      );

    new Uint8Array(body).set(
      result.bytes
    );

    return new Response(body, {
      status: 200,

      headers: {
        ...PRIVATE_HEADERS,

        "Content-Type":
          "application/pdf",

        "Content-Disposition":
          `attachment; filename="${result.fileName}"`,

        "Content-Length":
          String(
            result.bytes.byteLength
          ),

        "X-Card-Count":
          String(
            result.cardCount
          ),
      },
    });
  } catch (error) {
    const result =
      handleBulkActionError<never>(
        error
      );

    if (result.success) {
      return errorResponse(
        "Unexpected bulk print response.",
        500
      );
    }

    const statusMap = {
      UNAUTHENTICATED: 401,

      FORBIDDEN: 403,

      VALIDATION_ERROR: 400,

      NOT_FOUND: 404,

      CONFLICT: 409,

      INTERNAL_ERROR: 500,
    } as const;

    return errorResponse(
      result.error,

      statusMap[result.code] ??
        500
    );
  }
}