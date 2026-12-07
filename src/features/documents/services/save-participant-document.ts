
import {
  useNPCMSStore,
  canAccessState,
} from "@/stores/npcms-store";

import type {
  AdminProfile,
} from "@/types/auth.types";

import type {
  DocumentType,
  DocumentRecord,
  ValidatedDocument,
} from "../types/document.types";

import {
  saveDocument,
  deleteDocument,
  createDocumentReference,
} from "./document-storage";

export async function saveParticipantDocument(
  participantId: string,
  type: DocumentType,
  file: ValidatedDocument,
  admin: AdminProfile,
  expectedReference: string,
  allowReplacement = false
): Promise<DocumentRecord> {
  const state = useNPCMSStore.getState();

  const participant =
    state.participants.find(
      (item) =>
        item.id === participantId &&
        !item.deletedAt
    );

  if (
    !participant ||
    !canAccessState(
      admin,
      participant.stateId
    )
  ) {
    throw new Error(
      "Participant unavailable."
    );
  }

  const previousReference =
    type === "SIGNED_REGISTRATION_FORM"
      ? participant.signedForm
      : state.documents.find(
          (item) =>
            item.participantId ===
              participantId &&
            item.type === type
        )?.reference ?? "";

  if (
    previousReference !== expectedReference
  ) {
    throw new Error(
      "Document changed after preview. Select the file again."
    );
  }

  if (
    previousReference &&
    !allowReplacement
  ) {
    throw new Error(
      "Confirm replacement of the existing document."
    );
  }

  if (
    type === "BIOMETRIC_EXEMPTION_EVIDENCE"
  ) {
    const activeExemption =
      state.biometricExemptions.some(
        (item) =>
          item.participantId ===
            participantId &&
          (
            item.status === "PENDING" ||
            item.status === "APPROVED"
          )
      );

    if (activeExemption) {
      throw new Error(
        "Evidence is locked by an active exemption request."
      );
    }
  }

  const id = crypto.randomUUID();

  const document: DocumentRecord = {
    id,

    participantId,
    registrationId:
      participant.registrationId,

    stateId: participant.stateId,

    type,

    fileName: file.fileName,
    contentType: file.contentType,
    size: file.size,

    reference:
      createDocumentReference(id),

    uploadedBy: admin.id,
    uploadedByName: admin.fullName,

    uploadedAt:
      new Date().toISOString(),

    previousReference:
      previousReference || null,
  };

  await saveDocument({
    ...document,
    blob: file.blob,
  });

  try {
    useNPCMSStore
      .getState()
      .saveParticipantDocumentRecord(
        document,
        previousReference,
        admin
      );
  } catch (error) {
    const committed =
      useNPCMSStore
        .getState()
        .documents.some(
          (item) => item.id === id
        );

    if (!committed) {
      await deleteDocument(id).catch(
        console.error
      );
    }

    throw error;
  }

  return document;
}
