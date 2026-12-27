import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  PUBLIC_VERIFICATION_CONFIG,
  PUBLIC_VERIFICATION_HEADERS,
  PUBLIC_VERIFICATION_MESSAGES,
} from "@/features/id-cards/constants/public-verification.constants";

import {
  consumePublicVerificationRateLimit,
} from "@/features/id-cards/services/public-verification-rate-limit.service";

import {
  verifyPublicIdCard,
} from "@/features/id-cards/services/public-verification.service";

import type {
  PublicVerificationResponse,
} from "@/features/id-cards/types/public-verification.types";

export const maxDuration = 15;

function respond(
  body: PublicVerificationResponse,

  status = 200,

  additionalHeaders:
    Record<string, string> = {}
) {
  return NextResponse.json(
    body,
    {
      status,

      headers: {
        ...PUBLIC_VERIFICATION_HEADERS,

        ...additionalHeaders,
      },
    }
  );
}

function invalidResponse(
  status = 200
) {
  return respond(
    {
      status: "INVALID",

      valid: false,

      message:
        PUBLIC_VERIFICATION_MESSAGES
          .INVALID,
    },
    status
  );
}

function unavailableResponse() {
  return respond(
    {
      status: "UNAVAILABLE",

      valid: false,

      message:
        PUBLIC_VERIFICATION_MESSAGES
          .UNAVAILABLE,
    },
    503
  );
}

async function readLimitedJson(
  request: NextRequest
): Promise<unknown> {
  const maxBytes =
    PUBLIC_VERIFICATION_CONFIG
      .MAX_REQUEST_BYTES;

  const declaredLength =
    request.headers.get(
      "content-length"
    );

  if (declaredLength !== null) {
    const length =
      Number(declaredLength);

    if (
      !Number.isSafeInteger(length) ||
      length < 0 ||
      length > maxBytes
    ) {
      throw new Error(
        "Invalid request length."
      );
    }
  }

  const reader =
    request.body?.getReader();

  if (!reader) {
    throw new Error(
      "Missing request body."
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

        throw new Error(
          "Request is too large."
        );
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  return JSON.parse(
    Buffer.concat(chunks)
      .toString("utf8")
  );
}

export async function POST(
  request: NextRequest
) {
  try {
    const configuredUrl =
      process.env.NPCMS_PUBLIC_APP_URL;

    if (!configuredUrl) {
      return unavailableResponse();
    }

    const expectedOrigin =
      new URL(configuredUrl).origin;

    if (
      request.headers.get(
        "origin"
      ) !== expectedOrigin
    ) {
      return invalidResponse(403);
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
      return invalidResponse(415);
    }

    // Rate-limit verification attempts
    // before processing their tokens.

    const rateLimit =
      await consumePublicVerificationRateLimit(
        request.headers
      );

    if (!rateLimit.allowed) {
      return respond(
        {
          status: "RATE_LIMITED",

          valid: false,

          message:
            PUBLIC_VERIFICATION_MESSAGES
              .RATE_LIMITED,

          retryAfter:
            rateLimit.retryAfter,
        },

        429,

        {
          "Retry-After":
            String(
              rateLimit.retryAfter
            ),
        }
      );
    }

    let input: unknown;

    try {
      input =
        await readLimitedJson(
          request
        );
    } catch {
      return invalidResponse(400);
    }

    const result =
      await verifyPublicIdCard(
        input
      );

    return respond(result);
  } catch {
    // Never log plaintext QR credentials,
    // request bodies or raw IP addresses.

    return unavailableResponse();
  }
}

export async function GET() {
  return NextResponse.json(
    {
      error: "Method not allowed.",
    },

    {
      status: 405,

      headers: {
        ...PUBLIC_VERIFICATION_HEADERS,

        Allow: "POST",
      },
    }
  );
}