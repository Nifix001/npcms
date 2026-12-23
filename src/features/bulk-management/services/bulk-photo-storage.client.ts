"use client";

import {
  createBrowserClient,
} from "@supabase/ssr";

import type {
  Database,
} from "@/types/database.types";

import {
  reserveBulkPhotoItemAction,
  finalizeBulkPhotoItemAction,
} from "../actions/bulk-photo-upload.actions";

import type {
  PreparedPassportPhoto,
} from "../types/bulk-photo-upload.types";


export async function uploadPreparedPassportPhoto(
  itemId: string,

  prepared: PreparedPassportPhoto,

  onFinalizing: () => void
): Promise<{
  documentId: string;
}> {
  const reservation =
    await reserveBulkPhotoItemAction({
      itemId,

      fileSize: prepared.sizeBytes,

      fileHash: prepared.sha256,
    });

  if (!reservation.success) {
    throw new Error(
      reservation.error
    );
  }

  const {
    bucketId,
    objectPath,
  } = reservation.data;

  const supabase =
    createBrowserClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,

      process.env
        .NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
    );

  const {
    error: uploadError,
  } = await supabase.storage
    .from(bucketId)
    .upload(
      objectPath,

      prepared.blob,

      {
        contentType: "image/jpeg",

        cacheControl: "0",

        upsert: false,
      }
    );

  // An upload error does not necessarily mean
  // that the object was not stored.
  //
  // Attempt trusted finalization even after
  // an uncertain Storage response. The server
  // independently verifies the stored bytes.

  onFinalizing();

  const finalized =
    await finalizeBulkPhotoItemAction({
      itemId,
    });

  if (finalized.success) {
    return finalized.data;
  }

  if (uploadError) {
    throw new Error(
      "Storage upload outcome requires recovery."
    );
  }

  throw new Error(
    finalized.error
  );
}