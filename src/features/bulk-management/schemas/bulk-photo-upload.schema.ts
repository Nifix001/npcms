import { z } from "zod";

import {
  BULK_PHOTO_UPLOAD_LIMITS,
} from "../constants/bulk-photo-upload.constants";

const uuid = z.string().uuid();

export const bulkPhotoAssignmentSchema = z
  .object({
    photoId: uuid,

    participantId: uuid,

    originalFilename: z
      .string()
      .trim()
      .min(1)
      .max(255)
      .refine(
        (value) =>
          !/[\\/:*?"<>|\u0000-\u001f]/.test(
            value
          ),
        "Invalid photograph filename."
      ),

    matchMethod: z.enum([
      "REGISTRATION_ID",
      "EXCEL_FILENAME",
      "MANUAL",
    ]),

    expectedCurrentDocumentId:
      uuid.nullable(),

    replaceExistingPhoto:
      z.boolean(),
  })
  .strict()
  .refine(
    (value) =>
      value.expectedCurrentDocumentId === null ||
      value.replaceExistingPhoto,
    "Replacement consent is required."
  );

export const prepareBulkPhotoJobSchema = z
  .object({
    requestId: uuid,

    stateId: uuid,

    editionId: uuid,

    importJobId: uuid.nullable(),

    uploadMethod: z.enum([
      "MULTIPLE_FILES",
      "FOLDER",
      "ZIP",
    ]),

    items: z
      .array(bulkPhotoAssignmentSchema)
      .min(1)
      .max(
        BULK_PHOTO_UPLOAD_LIMITS.MAX_FILES
      ),
  })
  .strict()
  .superRefine((value, context) => {
    const participants = new Set<string>();

    const photos = new Set<string>();

    value.items.forEach((item, index) => {
      if (
        participants.has(item.participantId)
      ) {
        context.addIssue({
          code: "custom",

          path: ["items", index],

          message:
            "Duplicate participant assignment.",
        });
      }

      if (photos.has(item.photoId)) {
        context.addIssue({
          code: "custom",

          path: ["items", index],

          message:
            "Duplicate photograph identifier.",
        });
      }

      participants.add(item.participantId);

      photos.add(item.photoId);
    });
  });

export const reserveBulkPhotoItemSchema = z
  .object({
    itemId: uuid,

    fileSize: z
      .number()
      .int()
      .positive()
      .max(
        BULK_PHOTO_UPLOAD_LIMITS
          .MAX_OUTPUT_BYTES
      ),

    fileHash: z
      .string()
      .regex(/^[a-f0-9]{64}$/),
  })
  .strict();

export const bulkPhotoItemIdSchema = z
  .object({
    itemId: uuid,
  })
  .strict();

export const bulkPhotoJobIdSchema = z
  .object({
    jobId: uuid,
  })
  .strict();

export const preparedBulkPhotoJobSchema = z
  .object({
    jobId: uuid,

    items: z.array(
      z.object({
        itemId: uuid,

        photoId: uuid,

        participantId: uuid,
      })
    ),
  });

export const bulkPhotoReservationSchema = z
  .object({
    documentId: uuid,

    bucketId: z.literal(
      "participant-photos"
    ),

    objectPath: z.string().min(1),
  });

export type PrepareBulkPhotoJobInput =
  z.input<typeof prepareBulkPhotoJobSchema>;

export type PreparedBulkPhotoJob =
  z.infer<typeof preparedBulkPhotoJobSchema>;

export type BulkPhotoReservation =
  z.infer<typeof bulkPhotoReservationSchema>;

export type ReserveBulkPhotoItemInput =
  z.input<typeof reserveBulkPhotoItemSchema>;