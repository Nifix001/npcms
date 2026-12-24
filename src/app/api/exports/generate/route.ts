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
  generateSecureExport,
} from "@/features/exports/services/secure-export-generation.service";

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
  error: string,
  status: number
) {
  return NextResponse.json(
    {
      success: false,
      error,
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
      request.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase();

    if (
      contentType !== "application/json"
    ) {
      return errorResponse(
        "Unsupported content type.",
        415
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
        receivedBytes >
        MAX_REQUEST_BYTES
      ) {
        await reader.cancel();

        return errorResponse(
          "Export request is too large.",
          413
        );
      }

      chunks.push(value);
    }

    let payload: unknown;

    try {
      payload = JSON.parse(
        Buffer.concat(chunks)
          .toString("utf-8")
      );
    } catch {
      return errorResponse(
        "Invalid JSON request.",
        400
      );
    }

    const result =
      await generateSecureExport(
        payload
      );

    return NextResponse.json(
      {
        success: true,

        data: result,
      },
      {
        status: 201,

        headers: {
          "Cache-Control":
            "private, no-store",

          "X-Content-Type-Options":
            "nosniff",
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
      "Export generation failed.",
      500
    );
  }
}