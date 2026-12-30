import "server-only";

import QRCode from "qrcode";
import sharp from "sharp";

import { createClient } from "@/lib/supabase/server";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  authorizeIdCardAccess,
  authorizeIdCardStateAccess,
} from "./id-card-authorization.service";

import {
  getIdCardEligibility,
} from "./id-card-eligibility.service";

import {
  getIdCardVerificationUrl,
} from "./id-card-credential.service";

import {
  idCardRenderRequestSchema,
  idCardRenderDataSchema,
} from "../schemas/id-card-render.schema";

import {
  formatIdCardParticipantName,
} from "../utils/id-card-formatters";

import type {
  IdCardRenderData,
} from "../types/id-card-render.types";

import {
  getBrandingSettings,
} from "@/features/settings/services/branding-settings.service";

const MAX_PASSPORT_BYTES = 5 * 1024 * 1024;

async function normalizePassport(
  blob: Blob
): Promise<string> {
  if (
    blob.size === 0 ||
    blob.size > MAX_PASSPORT_BYTES
  ) {
    throw new BulkManagementError(
      "Invalid passport photograph size.",
      "VALIDATION_ERROR"
    );
  }

  try {
    const input = Buffer.from(
      await blob.arrayBuffer()
    );

    const image = sharp(input, {
      limitInputPixels: 25_000_000,
      failOn: "error",
    });

    const metadata = await image.metadata();

    if (
      !metadata.format ||
      !["jpeg", "png", "webp"].includes(
        metadata.format
      )
    ) {
      throw new Error(
        "Unsupported photograph format."
      );
    }

    const normalized = await image
      .rotate()
      .resize(450, 560, {
        fit: "contain",
        background: "#f1f5f9",
      })
      .flatten({
        background: "#ffffff",
      })
      .jpeg({
        quality: 85,
        mozjpeg: true,
      })
      .toBuffer();

    return (
      "data:image/jpeg;base64," +
      normalized.toString("base64")
    );
  } catch {
    throw new BulkManagementError(
      "The passport photograph could not be processed.",
      "VALIDATION_ERROR"
    );
  }
}

export async function getIdCardRenderData(
  input: unknown
): Promise<IdCardRenderData> {
  const { cardId } =
    idCardRenderRequestSchema.parse(input);

  await authorizeIdCardAccess("GENERATE");

  const supabase = await createClient();

  // 1. Retrieve the official card.
  const {
    data: card,
    error: cardError,
  } = await supabase
    .from("participant_id_cards")
    .select(`
      id,
      participant_id,
      state_id,
      edition_id,
      card_number,
      version,
      status,
      issued_at,
      expires_at
    `)
    .eq("id", cardId)
    .maybeSingle();

  if (cardError) {
    handleDatabaseError(cardError);
  }

  if (!card) {
    throw new BulkManagementError(
      "ID card not found.",
      "NOT_FOUND"
    );
  }

  await authorizeIdCardStateAccess(
    card.state_id,
    "GENERATE"
  );

  if (
    card.status !== "ACTIVE" ||
    Date.parse(card.expires_at) <= Date.now()
  ) {
    throw new BulkManagementError(
      "Only active, unexpired ID cards can be rendered.",
      "CONFLICT"
    );
  }

  // 2. Recheck current participant eligibility.
  const eligibility =
    await getIdCardEligibility({
      participantId: card.participant_id,
    });

  if (
    !eligibility.eligible ||
    eligibility.existingCardId !== card.id
  ) {
    throw new BulkManagementError(
      "This card no longer meets the eligibility requirements.",
      "CONFLICT"
    );
  }

  // 3. Retrieve participant details.
  const {
    data: participant,
    error: participantError,
  } = await supabase
    .from("participants")
    .select(`
      id,
      registration_id,
      surname,
      first_name,
      other_names,
      school_id,
      state_id,
      edition_id,
      verification_status
    `)
    .eq("id", card.participant_id)
    .eq("state_id", card.state_id)
    .eq("edition_id", card.edition_id)
    .is("deleted_at", null)
    .maybeSingle();

  if (participantError) {
    handleDatabaseError(participantError);
  }

  if (
    !participant ||
    participant.verification_status !== "VERIFIED"
  ) {
    throw new BulkManagementError(
      "Verified participant not found.",
      "NOT_FOUND"
    );
  }

  // 4. Retrieve related records in parallel.
  const [
    schoolResult,
    stateResult,
    editionResult,
    sportEntriesResult,
    passportResult,
  ] = await Promise.all([
    supabase
      .from("schools")
      .select("id, name")
      .eq("id", participant.school_id)
      .eq("state_id", card.state_id)
      .is("deleted_at", null)
      .maybeSingle(),

    supabase
      .from("states")
      .select("id, name")
      .eq("id", card.state_id)
      .maybeSingle(),

    supabase
      .from("championship_editions")
      .select("id, name, year")
      .eq("id", card.edition_id)
      .maybeSingle(),

    supabase
      .from("participant_sport_entries")
      .select("sport_id")
      .eq("participant_id", participant.id)
      .eq("state_id", card.state_id)
      .eq("edition_id", card.edition_id),

    supabase
      .from("participant_documents")
      .select(`
        id,
        bucket_id,
        object_path,
        content_type,
        size_bytes
      `)
      .eq("participant_id", participant.id)
      .eq("state_id", card.state_id)
      .eq("document_type", "PASSPORT_PHOTO")
      .eq("upload_status", "READY")
      .eq("is_current", true)
      .is("storage_deleted_at", null)
      .maybeSingle(),
  ]);

  for (const result of [
    schoolResult,
    stateResult,
    editionResult,
    sportEntriesResult,
    passportResult,
  ]) {
    if (result.error) {
      handleDatabaseError(result.error);
    }
  }

  const school = schoolResult.data;
  const state = stateResult.data;
  const edition = editionResult.data;
  const passport = passportResult.data;

  if (!school || !state || !edition) {
    throw new BulkManagementError(
      "Required card information is unavailable.",
      "NOT_FOUND"
    );
  }

  if (
    !passport ||
    passport.bucket_id !== "participant-photos"
  ) {
    throw new BulkManagementError(
      "A current passport photograph is required.",
      "CONFLICT"
    );
  }

  if (
    passport.size_bytes <= 0 ||
    passport.size_bytes > MAX_PASSPORT_BYTES
  ) {
    throw new BulkManagementError(
      "The passport photograph exceeds the allowed size.",
      "VALIDATION_ERROR"
    );
  }

  // 5. Resolve sport names.
  const sportIds = Array.from(
    new Set(
      (sportEntriesResult.data ?? []).map(
        (entry) => entry.sport_id
      )
    )
  );

  if (
    sportIds.length === 0 ||
    sportIds.length > 100
  ) {
    throw new BulkManagementError(
      "Invalid participant sports registration.",
      "CONFLICT"
    );
  }

  const {
    data: sports,
    error: sportsError,
  } = await supabase
    .from("sports")
    .select("id, name")
    .in("id", sportIds)
    .order("name");

  if (sportsError) {
    handleDatabaseError(sportsError);
  }

  if (
    !sports ||
    sports.length !== sportIds.length
  ) {
    throw new BulkManagementError(
      "Participant sport information is incomplete.",
      "CONFLICT"
    );
  }

  // 6. Download the private passport photograph
  // using the authenticated administrator client.
  const {
    data: passportBlob,
    error: downloadError,
  } = await supabase.storage
    .from("participant-photos")
    .download(passport.object_path);

  if (downloadError || !passportBlob) {
    throw new BulkManagementError(
      "The passport photograph could not be retrieved.",
      "INTERNAL_ERROR"
    );
  }

  const passportDataUrl =
    await normalizePassport(passportBlob);

  // 7. Recover the existing QR credential.
  // This does not generate or replace the token.
  const verificationUrl =
    await getIdCardVerificationUrl({
      cardId: card.id,
    });

  let qrCodeDataUrl: string;

  try {
    qrCodeDataUrl = await QRCode.toDataURL(
      verificationUrl,
      {
        type: "image/png",
        width: 600,
        margin: 4,
        errorCorrectionLevel: "M",
        color: {
          dark: "#000000",
          light: "#ffffff",
        },
      }
    );
  } catch {
    throw new BulkManagementError(
      "The verification QR code could not be generated.",
      "INTERNAL_ERROR"
    );
  }

  // 8. Recheck eligibility after image generation.
  const latestEligibility =
    await getIdCardEligibility({
      participantId: participant.id,
    });

  if (
    !latestEligibility.eligible ||
    latestEligibility.existingCardId !== card.id
  ) {
    throw new BulkManagementError(
      "The card changed during preview generation. Please refresh.",
      "CONFLICT"
    );
  }

  // 9. Return only the approved rendering fields.

  const brandingRecord =
  await getBrandingSettings();

  const result =
    idCardRenderDataSchema.safeParse({
      cardId: card.id,

      cardNumber: card.card_number,

      participantId: participant.id,

      registrationId:
        participant.registration_id,

      participantName:
        formatIdCardParticipantName(
          participant.surname,
          participant.first_name,
          participant.other_names
        ),

      schoolName: school.name,

      stateName: state.name,

      sports: sports.map(
        (sport) => sport.name
      ),

      editionName: edition.name,

      editionYear: edition.year,

      branding: brandingRecord.settings,

      passportDataUrl,

      qrCodeDataUrl,

      version: card.version,

      issuedAt: card.issued_at,

      expiresAt: card.expires_at,

      status: "ACTIVE",
    });

  if (!result.success) {
    throw new BulkManagementError(
      "The card rendering data could not be validated.",
      "INTERNAL_ERROR"
    );
  }

  return result.data;
}