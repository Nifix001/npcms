import {
  BULK_PHOTO_UPLOAD_LIMITS,
} from "../constants/bulk-photo-upload.constants";

import type {
  BulkPhotoUploadItem,
  BulkPhotoUploadSummary,
  ConcurrentPhotoUploadOptions,
} from "../types/bulk-photo-upload.types";

import {
  preparePassportPhoto,
} from "../utils/prepare-passport-photo";

import type {
  MatchedPhoto,
} from "../types/photo-matching.types";

export function createPendingUploadItem(
  match: MatchedPhoto
): BulkPhotoUploadItem {
  if (!match.participant) {
    throw new Error(
      "A participant assignment is required."
    );
  }

  return {
    photoId: match.photo.id,

    participantId: match.participant.id,

    registrationId:
      match.participant.registrationId,

    fileName:
      match.photo.originalFilename,

    status: "PENDING",

    documentId: null,

    error: null,
  };
}

export function summarizePhotoUploads(
  items: BulkPhotoUploadItem[]
): BulkPhotoUploadSummary {
  return {
    totalFiles: items.length,

    pendingFiles: items.filter(
      (item) => item.status === "PENDING"
    ).length,

    activeFiles: items.filter(
      (item) =>
        item.status === "PREPARING" ||
        item.status === "UPLOADING" ||
        item.status === "FINALIZING"
    ).length,

    uploadedFiles: items.filter(
      (item) => item.status === "UPLOADED"
    ).length,

    failedFiles: items.filter(
      (item) => item.status === "FAILED"
    ).length,

    unconfirmedFiles: items.filter(
      (item) => item.status === "UNCONFIRMED"
    ).length,

    skippedFiles: items.filter(
      (item) => item.status === "SKIPPED"
    ).length,
  };
}

export async function executeConcurrentPhotoUploads({
  matches,

  upload,

  onUpdate,

  signal,
}: ConcurrentPhotoUploadOptions): Promise<
  BulkPhotoUploadItem[]
> {
  if (
    matches.length === 0 ||
    matches.length >
      BULK_PHOTO_UPLOAD_LIMITS.MAX_FILES
  ) {
    throw new Error(
      "Invalid photograph batch size."
    );
  }

  const participantIds =
    new Set<string>();

  for (const match of matches) {
    if (
      match.status !== "MATCHED" ||
      !match.participant ||
      !match.method ||
      match.photo.status !== "VALID"
    ) {
      throw new Error(
        "The batch contains an invalid assignment."
      );
    }

    if (
      match.participant.hasExistingPhoto &&
      !match.replaceExistingPhoto
    ) {
      throw new Error(
        "An existing photograph replacement has not been confirmed."
      );
    }

    if (
      participantIds.has(
        match.participant.id
      )
    ) {
      throw new Error(
        "Duplicate participant assignment detected."
      );
    }

    participantIds.add(
      match.participant.id
    );
  }

  const items = matches.map(
    createPendingUploadItem
  );

  const seenHashes = new Set<string>();

  let nextIndex = 0;

  function updateItem(
    index: number,

    changes: Partial<BulkPhotoUploadItem>
  ) {
    items[index] = {
      ...items[index],

      ...changes,
    };

    onUpdate({
      ...items[index],
    });
  }

  async function worker() {
    while (true) {
      const index = nextIndex++;

      if (index >= matches.length) {
        return;
      }

      if (signal?.aborted) {
        updateItem(index, {
          status: "SKIPPED",

          error:
            "Upload cancelled before processing.",
        });

        continue;
      }

      const match = matches[index];

      let uploadStarted = false;

      try {
        updateItem(index, {
          status: "PREPARING",
        });

        const prepared =
          await preparePassportPhoto(
            match.photo.file
          );

        if (signal?.aborted) {
          updateItem(index, {
            status: "SKIPPED",
          });

          continue;
        }

        if (
          seenHashes.has(prepared.sha256)
        ) {
          updateItem(index, {
            status: "FAILED",

            error:
              "Identical photograph content detected in this batch.",
          });

          continue;
        }

        seenHashes.add(prepared.sha256);

        updateItem(index, {
          status: "UPLOADING",
        });

        uploadStarted = true;

        const result = await upload(
          match,

          prepared,

          () =>
            updateItem(index, {
              status: "FINALIZING",
            })
        );

        updateItem(index, {
          status: "UPLOADED",

          documentId: result.documentId,

          error: null,
        });
      } catch {
        updateItem(index, {
          status: uploadStarted
            ? "UNCONFIRMED"
            : "FAILED",

          error: uploadStarted
            ? "Upload outcome requires database verification."
            : "Photograph preparation failed.",
        });
      }
    }
  }

  const workerCount = Math.min(
    matches.length,

    BULK_PHOTO_UPLOAD_LIMITS
      .MAX_CONCURRENT_UPLOADS
  );

  await Promise.all(
    Array.from(
      { length: workerCount },

      () => worker()
    )
  );

  return items;
}