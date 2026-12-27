import "server-only";

import {
  verifyIdCardToken,
} from "./id-card-verification.service";

import {
  PUBLIC_VERIFICATION_MESSAGES,
} from "../constants/public-verification.constants";

import {
  publicVerificationRequestSchema,
} from "../schemas/public-verification.schema";

import type {
  PublicVerificationResponse,
} from "../types/public-verification.types";

export async function verifyPublicIdCard(
  input: unknown
): Promise<PublicVerificationResponse> {
  const parsed =
    publicVerificationRequestSchema.safeParse(
      input
    );

  if (!parsed.success) {
    return {
      status: "INVALID",

      valid: false,

      message:
        PUBLIC_VERIFICATION_MESSAGES
          .INVALID,
    };
  }

  const result =
    await verifyIdCardToken({
      token: parsed.data.token,
    });

  if (!result.valid) {
    return {
      status: "INVALID",

      valid: false,

      message:
        PUBLIC_VERIFICATION_MESSAGES
          .INVALID,

      checkedAt:
        new Date().toISOString(),
    };
  }

  return {
    status: "VALID",

    valid: true,

    message:
      PUBLIC_VERIFICATION_MESSAGES
        .VALID,

    checkedAt:
      new Date().toISOString(),
  };
}