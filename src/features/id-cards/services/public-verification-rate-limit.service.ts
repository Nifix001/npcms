import "server-only";

import {
  createHmac,
} from "node:crypto";

import {
  isIP,
} from "node:net";

import {
  createPrivilegedClient,
} from "@/lib/supabase/privileged";

import {
  publicVerificationRateLimitSchema,
} from "../schemas/public-verification.schema";

import type {
  PublicVerificationRateLimitResult,
} from "../types/public-verification.types";

function getRateLimitSecret(): Buffer {
  const secret =
    process.env
      .NPCMS_VERIFICATION_RATE_LIMIT_SECRET;

  if (
    !secret ||
    !/^[a-fA-F0-9]{64}$/.test(
      secret
    )
  ) {
    throw new Error(
      "Verification rate limiting is not configured."
    );
  }

  return Buffer.from(
    secret,
    "hex"
  );
}

function resolveClientIdentifier(
  headers: Headers
): string {
  // Use the Vercel-provided client IP
  // header only on the Vercel deployment.

  if (
    process.env.VERCEL === "1"
  ) {
    const forwarded =
      headers.get(
        "x-vercel-forwarded-for"
      );

    const candidate =
      forwarded
        ?.split(",")[0]
        ?.trim();

    if (
      candidate &&
      isIP(candidate) !== 0
    ) {
      return candidate;
    }
  }

  // Do not trust arbitrary forwarded
  // headers on other deployments.

  if (
    process.env.NODE_ENV ===
    "development"
  ) {
    return "local-development";
  }

  return "unknown-client";
}

function createClientRateLimitKey(
  headers: Headers
): string {
  const secret =
    getRateLimitSecret();

  const identifier =
    resolveClientIdentifier(
      headers
    );

  // Rotate the derived identifier daily.

  const day = new Date()
    .toISOString()
    .slice(0, 10);

  return createHmac(
    "sha256",
    secret
  )
    .update(
      `npcms:public-verification:${day}:${identifier}`
    )
    .digest("hex");
}

export async function consumePublicVerificationRateLimit(
  headers: Headers
): Promise<PublicVerificationRateLimitResult> {
  const clientKey =
    createClientRateLimitKey(
      headers
    );

  const supabase =
    createPrivilegedClient();

  const {
    data,
    error,
  } = await supabase.rpc(
    "consume_id_card_verification_rate_limit",
    {
      p_client_key: clientKey,
    }
  );

  if (error) {
    throw new Error(
      "Verification rate limiting is unavailable."
    );
  }

  const result =
    publicVerificationRateLimitSchema.safeParse(
      data
    );

  if (!result.success) {
    throw new Error(
      "Invalid rate limit response."
    );
  }

  return result.data;
}