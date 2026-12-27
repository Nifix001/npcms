import {
  idCardTokenSchema,
} from "../schemas/id-card-qr.schema";

export type ExtractedVerificationToken =
  | {
      status: "READY";

      token: string;
    }
  | {
      status: "MISSING_TOKEN";
    }
  | {
      status: "INVALID";
    };

export function extractPublicVerificationToken(
  fragment: string
): ExtractedVerificationToken {
  if (
    fragment === "" ||
    fragment === "#"
  ) {
    return {
      status: "MISSING_TOKEN",
    };
  }

  if (
    !fragment.startsWith("#") ||
    fragment.length > 100
  ) {
    return {
      status: "INVALID",
    };
  }

  const token =
    fragment.slice(1);

  const result =
    idCardTokenSchema.safeParse(
      token
    );

  if (!result.success) {
    return {
      status: "INVALID",
    };
  }

  return {
    status: "READY",

    token: result.data,
  };
}