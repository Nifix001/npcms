import "server-only";

import { createClient } from "@/lib/supabase/server";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeStateAction,
} from "@/features/authorization/services/authorization.service";

import {
  BulkManagementError,
  handleDatabaseError,
} from "../utils/bulk-management-error";

import {
  PHOTO_MATCHING_LIMITS,
} from "../constants/photo-matching.constants";

import {
  photoMatchingContextSchema,
} from "../schemas/photo-matching.schema";

import type {
  PhotoMatchingContextData,
  PhotoMatchingImportJob,
  PhotoParticipantCandidate,
  PhotoImportMapping,
} from "../types/photo-matching.types";

import {
  getBulkJobOptions,
} from "./bulk-job-options.service";

export async function getPhotoMatchingContext(
  input: unknown
): Promise<PhotoMatchingContextData> {
  const {
    stateId,
    editionId,
    importJobId,
  } = photoMatchingContextSchema.parse(input);

  await authorizeStateAction(
    PERMISSIONS.PHOTOS_UPLOAD,
    stateId
  );

  await authorizeStateAction(
    PERMISSIONS.PARTICIPANTS_VIEW,
    stateId
  );

  const options =
    await getBulkJobOptions("photos");

  const state = options.states.find(
    (item) => item.id === stateId
  );

  const edition = options.editions.find(
    (item) => item.id === editionId
  );

  if (
    !state ||
    !edition ||
    !edition.isCurrent ||
    ![
      "REGISTRATION_OPEN",
      "REGISTRATION_CLOSED",
    ].includes(edition.status)
  ) {
    throw new BulkManagementError(
      "The selected state or championship edition is unavailable.",
      "VALIDATION_ERROR"
    );
  }

  const supabase = await createClient();

  const {
    data: jobRows,
    error: jobsError,
  } = await supabase
    .from("import_jobs")
    .select("id, file_name, status, created_at")
    .eq("state_id", stateId)
    .eq("edition_id", editionId)
    .in("status", [
      "COMPLETED",
      "PARTIALLY_COMPLETED",
    ])
    .order("created_at", {
      ascending: false,
    })
    .limit(100);

  if (jobsError) {
    handleDatabaseError(jobsError);
  }

  const importJobs: PhotoMatchingImportJob[] =
    (jobRows ?? []).flatMap((job) => {
      if (
        job.status !== "COMPLETED" &&
        job.status !== "PARTIALLY_COMPLETED"
      ) {
        return [];
      }

      return [{
        id: job.id,

        fileName: job.file_name,

        status: job.status,

        createdAt: job.created_at,
      }];
    });

  if (
    importJobId &&
    !importJobs.some(
      (job) => job.id === importJobId
    )
  ) {
    const {
      data: selectedJob,
      error: selectedJobError,
    } = await supabase
      .from("import_jobs")
      .select("id, file_name, status, created_at")
      .eq("id", importJobId)
      .eq("state_id", stateId)
      .eq("edition_id", editionId)
      .in("status", [
        "COMPLETED",
        "PARTIALLY_COMPLETED",
      ])
      .maybeSingle();

    if (selectedJobError) {
      handleDatabaseError(selectedJobError);
    }

    if (
      !selectedJob ||
      (
        selectedJob.status !== "COMPLETED" &&
        selectedJob.status !== "PARTIALLY_COMPLETED"
      )
    ) {
      throw new BulkManagementError(
        "The selected import job is unavailable.",
        "NOT_FOUND"
      );
    }

    importJobs.unshift({
      id: selectedJob.id,

      fileName: selectedJob.file_name,

      status: selectedJob.status,

      createdAt: selectedJob.created_at,
    });
  }

  const participants: PhotoParticipantCandidate[] =
    [];

  const pageSize =
    PHOTO_MATCHING_LIMITS.DATABASE_PAGE_SIZE;

  const schoolNames =
    new Map<string, string>();

  // Load active schools within the selected state.

  for (
    let offset = 0;
    ;
    offset += pageSize
  ) {
    const {
      data,
      error,
    } = await supabase
      .from("schools")
      .select("id, name")
      .eq("state_id", stateId)
      .is("deleted_at", null)
      .order("id")
      .range(
        offset,
        offset + pageSize - 1
      );

    if (error) {
      handleDatabaseError(error);
    }

    for (const school of data ?? []) {
      schoolNames.set(
        school.id,
        school.name
      );
    }

    if (
      !data ||
      data.length < pageSize
    ) {
      break;
    }
  }

  // Load participants using explicit state
  // and championship edition filters.

  for (
    let offset = 0;
    ;
    offset += pageSize
  ) {
    const {
      data,
      error,
    } = await supabase
      .from("participants")
      .select(`
        id,
        state_id,
        edition_id,
        registration_id,
        surname,
        first_name,
        other_names,
        school_id
      `)
      .eq("state_id", stateId)
      .eq("edition_id", editionId)
      .is("deleted_at", null)
      .order("id")
      .range(
        offset,
        offset + pageSize - 1
      );

    if (error) {
      handleDatabaseError(error);
    }

    for (const participant of data ?? []) {
      participants.push({
        id: participant.id,

        stateId: participant.state_id,

        editionId: participant.edition_id,

        registrationId:
          participant.registration_id,

        fullName: [
          participant.surname,

          participant.first_name,

          participant.other_names,
        ]
          .filter(Boolean)
          .join(" "),

        schoolName:
          schoolNames.get(
            participant.school_id
          ) ?? "School unavailable",

        hasExistingPhoto: false,

        currentPhotoDocumentId: null,
      });
    }

    if (
      participants.length >
      PHOTO_MATCHING_LIMITS
        .MAX_PARTICIPANT_CANDIDATES
    ) {
      throw new BulkManagementError(
        "The participant directory exceeds the current matching limit.",
        "VALIDATION_ERROR"
      );
    }

    if (
      !data ||
      data.length < pageSize
    ) {
      break;
    }
  }

  const participantIds =
    new Set(
      participants.map(
        (participant) => participant.id
      )
    );

  const existingPhotoIds =
    new Map<string, string>();

  const batchSize =
    PHOTO_MATCHING_LIMITS
      .DATABASE_BATCH_SIZE;

  // Retrieve only current passport photo metadata.
  // No image files or signed URLs are returned.

  for (
    let index = 0;
    index < participants.length;
    index += batchSize
  ) {
    const ids = participants
      .slice(index, index + batchSize)
      .map(
        (participant) => participant.id
      );

    const { data, error } = await supabase
      .from("participant_documents")
      .select("id, participant_id")
      .eq("state_id", stateId)
      .eq("document_type", "PASSPORT_PHOTO")
      .eq("upload_status", "READY")
      .eq("is_current", true)
      .is("storage_deleted_at", null)
      .in("participant_id", ids);

    if (error) {
      handleDatabaseError(error);
    }

    for (const document of data ?? []) {
      existingPhotoIds.set(
        document.participant_id,
        document.id
      );
    }
  }

  const candidates = participants.map(
    (participant) => ({
      ...participant,

      hasExistingPhoto:
        existingPhotoIds.has(participant.id),

      currentPhotoDocumentId:
        existingPhotoIds.get(participant.id) ??
        null,
    })
  );

  const mappings: PhotoImportMapping[] =
    [];

  // Excel filename mappings are loaded only
  // from the explicitly selected import job.

  if (importJobId) {
    for (
      let offset = 0;
      ;
      offset += pageSize
    ) {
      const {
        data,
        error,
      } = await supabase
        .from("import_job_rows")
        .select(
          "participant_id, passport_filename"
        )
        .eq("import_job_id", importJobId)
        .eq("state_id", stateId)
        .eq("edition_id", editionId)
        .eq("status", "IMPORTED")
        .not("participant_id", "is", null)
        .not("passport_filename", "is", null)
        .order("row_number")
        .range(
          offset,
          offset + pageSize - 1
        );

      if (error) {
        handleDatabaseError(error);
      }

      for (const row of data ?? []) {
        if (
          row.participant_id &&
          row.passport_filename &&
          participantIds.has(
            row.participant_id
          )
        ) {
          mappings.push({
            participantId:
              row.participant_id,

            filename:
              row.passport_filename,
          });
        }
      }

      if (
        !data ||
        data.length < pageSize
      ) {
        break;
      }
    }
  }

  return {
    stateId,

    editionId,

    importJobId: importJobId ?? null,

    participants: candidates,

    mappings,

    importJobs,
  };
}