import {
  ID_CARD_QR_CONFIG,
} from "../constants/id-card-qr.constants";

import {
  idCardTokenSchema,
} from "../schemas/id-card-qr.schema";

function getPublicApplicationOrigin(): string {
  const configuredUrl =
    process.env.NPCMS_PUBLIC_APP_URL;

  if (!configuredUrl) {
    throw new Error(
      "NPCMS public application URL is not configured."
    );
  }

  const url = new URL(configuredUrl);

  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  ) {
    throw new Error(
      "NPCMS public application URL must be an origin."
    );
  }

  const isLocalhost =
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1";

  if (
    url.protocol !== "https:" &&
    !(
      process.env.NODE_ENV !== "production" &&
      isLocalhost &&
      url.protocol === "http:"
    )
  ) {
    throw new Error(
      "NPCMS verification requires an HTTPS origin."
    );
  }

  return url.origin;
}

export function createIdCardVerificationUrl(
  token: string
): string {
  const validatedToken =
    idCardTokenSchema.parse(token);

  const url = new URL(
    ID_CARD_QR_CONFIG.VERIFICATION_PATH,

    getPublicApplicationOrigin()
  );

  url.hash = validatedToken;

  return url.toString();
}