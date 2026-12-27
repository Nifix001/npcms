import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  prepareIdCardPdf,
} from "@/features/id-cards/services/id-card-print.service";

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

const MAX_REQUEST_BYTES = 2048;

export async function POST(
  request: NextRequest
) {
  try {
    // Require a same-origin browser request.

    const origin =
      request.headers.get("origin");

    const configuredOrigin =
      process.env.NPCMS_PUBLIC_APP_URL;

    if (!configuredOrigin) {
      return NextResponse.json(
        {
          error:
            "Card printing configuration is unavailable.",
        },
        {
          status: 500,

          headers: PRIVATE_HEADERS,
        }
      );
    }

    const allowedOrigin =
      new URL(configuredOrigin).origin;

    if (origin !== allowedOrigin) {
      return NextResponse.json(
        {
          error:
            "Invalid request origin.",
        },
        {
          status: 403,

          headers: PRIVATE_HEADERS,
        }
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
      return NextResponse.json(
        {
          error:
            "Invalid request content type.",
        },
        {
          status: 415,

          headers: PRIVATE_HEADERS,
        }
      );
    }

    const contentLength = Number(
      request.headers.get(
        "content-length"
      ) ?? 0
    );

    if (
      contentLength >
      MAX_REQUEST_BYTES
    ) {
      return NextResponse.json(
        {
          error:
            "Request is too large.",
        },
        {
          status: 413,

          headers: PRIVATE_HEADERS,
        }
      );
    }

    // Bound the actual body size even
    // when Content-Length is unavailable.

    const reader =
      request.body?.getReader();

    if (!reader) {
      return NextResponse.json(
        {
          error:
            "Missing request body.",
        },
        {
          status: 400,

          headers: PRIVATE_HEADERS,
        }
      );
    }

    const chunks: Uint8Array[] = [];

    let totalBytes = 0;

    try {
      while (true) {
        const {
          done,
          value,
        } = await reader.read();

        if (done) break;

        totalBytes += value.byteLength;

        if (
          totalBytes >
          MAX_REQUEST_BYTES
        ) {
          await reader.cancel();

          return NextResponse.json(
            {
              error:
                "Request is too large.",
            },
            {
              status: 413,

              headers: PRIVATE_HEADERS,
            }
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
        Buffer.concat(chunks).toString(
          "utf8"
        )
      );
    } catch {
      return NextResponse.json(
        {
          error:
            "Invalid JSON request.",
        },
        {
          status: 400,

          headers: PRIVATE_HEADERS,
        }
      );
    }

    const result =
      await prepareIdCardPdf(input);

    // Create an independent ArrayBuffer
    // compatible with the Response body type.

    const body = new ArrayBuffer(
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
          result.contentType,

        "Content-Disposition":
          `attachment; filename="${result.fileName}"`,

        "Content-Length":
          String(
            result.bytes.byteLength
          ),
      },
    });
  } catch (error) {
    const result =
      handleBulkActionError<never>(
        error
      );

    if (result.success) {
      return NextResponse.json(
        {
          error:
            "Unexpected print response.",
        },
        {
          status: 500,

          headers: PRIVATE_HEADERS,
        }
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

    return NextResponse.json(
      {
        error: result.error,

        code: result.code,
      },
      {
        status:
          statusMap[result.code] ??
          500,

        headers: PRIVATE_HEADERS,
      }
    );
  }
}