import type {
  SelectedPhoto,
} from "../types/photo-selection.types";

import type {
  MatchedPhoto,
  PhotoMatchingContextData,
  PhotoMatchingSummary,
} from "../types/photo-matching.types";

import {
  normalizePhotoFilename,
} from "./photo-file-validation";

function normalizeRegistrationId(
  value: string
): string {
  return value
    .normalize("NFC")
    .trim()
    .toUpperCase();
}

function getFilenameWithoutExtension(
  filename: string
): string {
  const index = filename.lastIndexOf(".");

  return index > 0
    ? filename.slice(0, index)
    : filename;
}

export function enforceUniquePhotoAssignments(
  matches: MatchedPhoto[]
): MatchedPhoto[] {
  const counts = new Map<string, number>();

  for (const match of matches) {
    if (!match.participant) {
      continue;
    }

    const id = match.participant.id;

    counts.set(
      id,
      (counts.get(id) ?? 0) + 1
    );
  }

  return matches.map((match) => {
    if (!match.participant) {
      return match;
    }

    const duplicated =
      (counts.get(match.participant.id) ?? 0) > 1;

    return {
      ...match,

      status: duplicated
        ? "CONFLICT"
        : "MATCHED",

      message: duplicated
        ? "Multiple photographs are assigned to this participant."
        : null,
    };
  });
}

export function matchParticipantPhotos(
  photos: SelectedPhoto[],

  context: PhotoMatchingContextData
): MatchedPhoto[] {
  const participantById = new Map(
    context.participants.map(
      (participant) => [
        participant.id,
        participant,
      ]
    )
  );

  const participantByRegistrationId =
    new Map(
      context.participants.map(
        (participant) => [
          normalizeRegistrationId(
            participant.registrationId
          ),
          participant,
        ]
      )
    );

  const filenameMappings =
    new Map<string, Set<string>>();

  for (const mapping of context.mappings) {
    const key = normalizePhotoFilename(
      mapping.filename
    );

    const ids =
      filenameMappings.get(key) ??
      new Set<string>();

    ids.add(mapping.participantId);

    filenameMappings.set(key, ids);
  }

  const matches: MatchedPhoto[] = photos
    .filter(
      (photo) => photo.status === "VALID"
    )
    .map((photo) => {
      const registrationKey =
        normalizeRegistrationId(
          getFilenameWithoutExtension(
            photo.originalFilename
          )
        );

      const registrationMatch =
        participantByRegistrationId.get(
          registrationKey
        );

      const mappedIds = Array.from(
        filenameMappings.get(
          photo.matchingKey
        ) ?? []
      );

      if (mappedIds.length > 1) {
        return {
          photo,

          participant: null,

          status: "CONFLICT",

          method: null,

          replaceExistingPhoto: false,

          message:
            "The Excel filename identifies multiple participants.",
        };
      }

      const excelMatch =
        mappedIds.length === 1
          ? participantById.get(
              mappedIds[0]
            )
          : undefined;

      if (
        registrationMatch &&
        excelMatch &&
        registrationMatch.id !==
          excelMatch.id
      ) {
        return {
          photo,

          participant: null,

          status: "CONFLICT",

          method: null,

          replaceExistingPhoto: false,

          message:
            "Registration ID and Excel filename identify different participants.",
        };
      }

      const participant =
        registrationMatch ??
        excelMatch;

      if (!participant) {
        return {
          photo,

          participant: null,

          status: "UNMATCHED",

          method: null,

          replaceExistingPhoto: false,

          message:
            "No matching participant was found.",
        };
      }

      return {
        photo,

        participant,

        status: "MATCHED",

        method: registrationMatch
          ? "REGISTRATION_ID"
          : "EXCEL_FILENAME",

        replaceExistingPhoto: false,

        message: null,
      };
    });

  return enforceUniquePhotoAssignments(
    matches
  );
}

export function createPhotoMatchingSummary(
  matches: MatchedPhoto[]
): PhotoMatchingSummary {
  return {
    totalFiles: matches.length,

    matchedFiles: matches.filter(
      (match) => match.status === "MATCHED"
    ).length,

    unmatchedFiles: matches.filter(
      (match) => match.status === "UNMATCHED"
    ).length,

    conflictingFiles: matches.filter(
      (match) => match.status === "CONFLICT"
    ).length,

    existingPhotoFiles: matches.filter(
      (match) =>
        match.participant?.hasExistingPhoto
    ).length,

    readyFiles: matches.filter(
      (match) =>
        match.status === "MATCHED" &&
        match.participant !== null &&
        (
          !match.participant.hasExistingPhoto ||
          match.replaceExistingPhoto
        )
    ).length,
  };
}