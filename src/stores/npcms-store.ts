"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import { mockParticipants } from "@/data/mock-participants";

import type { AdminProfile } from "@/types/auth.types";

import type {
  Participant,
  ActivityLog,
} from "@/features/participants/types/participant.types";

import {
  participantSchema,
  type ParticipantFormValues,
} from "@/features/participants/schemas/participant.schema";

import { mockSchools } from "@/data/mock-schools";

import type {
  School,
} from "@/features/schools/types/school.types";

import {
  schoolSchema,
  type SchoolFormValues,
} from "@/features/schools/schemas/school.schema";

import type {
  BiometricEnrollment,
  BiometricExemption,
  FingerprintCapture,
  ExemptionReason,
} from "@/features/biometrics/types/biometric.types";

import {
  getBiometricStatus,
} from "@/features/biometrics/types/biometric.types";

import type {
  VerificationRecord,
  VerificationChecklist,
  VerificationDecision,
} from "@/features/verification/types/verification.types";

import {
  VERIFICATION_CHECKLIST_ITEMS,
} from "@/features/verification/types/verification.types";

import type {
  ImportJob,
  ImportRow,
  ImportResult,
} from "@/features/imports/types/import.types";

import type {
  PhotoUploadJob,
} from "@/features/photos/types/photo.types";

import type {
  DocumentRecord,
} from "@/features/documents/types/document.types";

import {
  getDocumentId,
} from "@/features/documents/services/document-storage";

import type {
  ExportJob,
} from "@/features/exports/types/export.types";

interface NPCMSStore {
  participants: Participant[];
  activities: ActivityLog[];

  biometricEnrollments: BiometricEnrollment[];

  biometricExemptions: BiometricExemption[];

  verificationRecords: VerificationRecord[];

  addParticipant: (
    values: ParticipantFormValues,
    admin: AdminProfile
  ) => Participant;

  updateParticipant: (
    id: string,
    values: ParticipantFormValues,
    admin: AdminProfile
  ) => void;

  deleteParticipant: (
    id: string,
    admin: AdminProfile
  ) => void;
  schools: School[];

  addSchool: (
    values: SchoolFormValues,
    admin: AdminProfile
  ) => School;

  updateSchool: (
    id: string,
    values: SchoolFormValues,
    admin: AdminProfile
  ) => void;

  deleteSchool: (
    id: string,
    admin: AdminProfile
  ) => void;

  saveFingerprint: (
    participantId: string,
    capture: FingerprintCapture,
    admin: AdminProfile
  ) => void;

  requestBiometricExemption: (
    participantId: string,
    reason: ExemptionReason,
    description: string,
    evidenceReference: string,
    admin: AdminProfile
  ) => void;

  reviewBiometricExemption: (
    exemptionId: string,
    decision: "APPROVED" | "REJECTED",
    remarks: string,
    admin: AdminProfile
  ) => void;

  reviewParticipant: (
    participantId: string,
    decision: VerificationDecision,
    checklist: VerificationChecklist,
    remarks: string,
    admin: AdminProfile
  ) => void;

  importJobs: ImportJob[];

  importParticipants: (
    fileName: string,
    rows: ImportRow[],
    admin: AdminProfile
  ) => ImportResult;
  photoUploadJobs: PhotoUploadJob[];

  updateParticipantPhoto: (
    participantId: string,
    photoReference: string,
    expectedReference: string,
    admin: AdminProfile
  ) => void;

  addPhotoUploadJob: (
    job: PhotoUploadJob,
    admin: AdminProfile
  ) => void;

  documents: DocumentRecord[];

  saveParticipantDocumentRecord: (
    document: DocumentRecord,
    expectedReference: string,
    admin: AdminProfile
  ) => void;

  exportJobs: ExportJob[];

  addExportJob: (
    job: ExportJob,
    admin: AdminProfile
  ) => void;

  resetDemoData: () => void;
}

export function canAccessState(
  admin: AdminProfile,
  stateId: string
) {
  return (
    admin.role === "NATIONAL_ADMIN" ||
    admin.role === "SUPER_ADMIN" ||
    (
      admin.role === "STATE_ADMIN" &&
      admin.stateId === stateId
    )
  );
}
export function canVerifyParticipant(
  admin: AdminProfile,
  stateId: string
): boolean {
  return (
    admin.role === "STATE_ADMIN" &&
    admin.stateId === stateId
  );
}
export const useNPCMSStore = create<NPCMSStore>()(
  persist(
    (set, get) => ({
      participants: mockParticipants,
      schools: mockSchools,
      activities: [],
      biometricEnrollments: [],
      biometricExemptions: [],
      verificationRecords: [],
      importJobs: [],
      photoUploadJobs: [],
      documents: [],
      exportJobs: [],


      addParticipant: (values, admin) => {
        const data = participantSchema.parse(values);

        const school = get().schools.find(
          (item) =>
            item.id === data.schoolId &&
            !item.deletedAt
        );

        if (!school || school.stateId !== data.stateId) {
          throw new Error(
            "Select a valid school within the assigned state."
          );
        }

        data.schoolName = school.name;
        data.schoolAddress = school.address;

        if (!canAccessState(admin, data.stateId)) {
          throw new Error("Invalid state assignment.");
        }

        const participants = get().participants;

        const duplicate = participants.some(
          (participant) =>
            !participant.deletedAt &&
            participant.stateId === data.stateId &&
            participant.schoolId === data.schoolId &&
            participant.admissionNumber.trim().toLowerCase() ===
            data.admissionNumber.trim().toLowerCase()
        );

        if (duplicate) {
          throw new Error(
            "A participant with this school admission number already exists."
          );
        }

        const prefix = `NPC-2027-${data.stateId}-`;

        const lastNumber = participants
          .filter((p) => p.registrationId.startsWith(prefix))
          .reduce(
            (max, p) =>
              Math.max(
                max,
                Number(p.registrationId.split("-").pop()) || 0
              ),
            0
          );

        const now = new Date().toISOString();

        const participant: Participant = {
          ...data,

          id: crypto.randomUUID(),

          registrationId:
            `${prefix}${String(lastNumber + 1).padStart(6, "0")}`,

          edition: 2027,

          biometricStatus: "NOT_ENROLLED",
          verificationStatus: "PENDING",
          verificationRemarks: "",

          biometrics: {
            leftThumb: false,
            rightThumb: false,
            exemptionReason: "",
            exemptionEvidence: "",
            exemptionApproved: false,
          },

          createdAt: now,
          updatedAt: now,
          createdBy: admin.fullName,

          verifiedAt: null,
          verifiedBy: null,
          deletedAt: null,
          passportPhoto: "",
          signedForm: "",
        };

        set((state) => ({
          participants: [
            participant,
            ...state.participants,
          ],

          activities: [
            {
              id: crypto.randomUUID(),
              action: "CREATE_PARTICIPANT",
              description:
                `Registered ${participant.firstName} ${participant.surname}`,
              participantId: participant.id,
              stateId: participant.stateId,
              performedBy: admin.fullName,
              createdAt: now,
            },
            ...state.activities,
          ],
        }));

        return participant;
      },

      updateParticipant: (id, values, admin) => {
        const data = participantSchema.parse(values);

        const school = get().schools.find(
          (item) =>
            item.id === data.schoolId &&
            !item.deletedAt
        );

        if (!school || school.stateId !== data.stateId) {
          throw new Error(
            "Select a valid school within the assigned state."
          );
        }

        data.schoolName = school.name;
        data.schoolAddress = school.address;

        const participant = get().participants.find(
          (p) => p.id === id && !p.deletedAt
        );

        if (
          !participant ||
          !canAccessState(admin, participant.stateId)
        ) {
          throw new Error("Participant unavailable.");
        }

        if (data.stateId !== participant.stateId) {
          throw new Error(
            "Participant state cannot be changed."
          );
        }

        const duplicate = get().participants.some(
          (p) =>
            p.id !== id &&
            !p.deletedAt &&
            p.stateId === data.stateId &&
            p.schoolName.trim().toLowerCase() ===
            data.schoolName.trim().toLowerCase() &&
            p.admissionNumber.trim().toLowerCase() ===
            data.admissionNumber.trim().toLowerCase()
        );

        if (duplicate) {
          throw new Error("Duplicate admission number.");
        }

        const now = new Date().toISOString();

        set((state) => ({
          participants: state.participants.map((p) =>
            p.id === id
              ? {
                ...p,
                ...data,
                updatedAt: now,

                passportPhoto: p.passportPhoto,
                signedForm: p.signedForm,

                biometricStatus: p.biometricStatus,

                verificationStatus: "PENDING" as const,
                verificationRemarks: "",
                verifiedAt: null,
                verifiedBy: null,
                // Updated records require another review.
                // Preserve existing biometric enrolment.

              }
              : p
          ),

          activities: [
            {
              id: crypto.randomUUID(),
              action: "UPDATE_PARTICIPANT",
              description:
                `Updated ${participant.firstName} ${participant.surname}`,
              participantId: id,
              stateId: participant.stateId,
              performedBy: admin.fullName,
              createdAt: now,
            },
            ...state.activities,
          ],
        }));
      },

      deleteParticipant: (id, admin) => {
        const participant = get().participants.find(
          (p) => p.id === id && !p.deletedAt
        );

        if (
          !participant ||
          !canAccessState(admin, participant.stateId)
        ) {
          throw new Error("Participant unavailable.");
        }

        const now = new Date().toISOString();

        set((state) => ({
          participants: state.participants.map((p) =>
            p.id === id
              ? { ...p, deletedAt: now, updatedAt: now }
              : p
          ),

          activities: [
            {
              id: crypto.randomUUID(),
              action: "DELETE_PARTICIPANT",
              description:
                `Archived ${participant.firstName} ${participant.surname}`,
              participantId: id,
              stateId: participant.stateId,
              performedBy: admin.fullName,
              createdAt: now,
            },
            ...state.activities,
          ],
        }));
      },

      addSchool: (values, admin) => {
        const data = schoolSchema.parse(values);

        if (!canAccessState(admin, data.stateId)) {
          throw new Error("Invalid state assignment.");
        }

        const schools = get().schools;

        const duplicate = schools.some(
          (school) =>
            !school.deletedAt &&
            school.stateId === data.stateId &&
            school.name.toLowerCase() === data.name.toLowerCase() &&
            school.lga.toLowerCase() === data.lga.toLowerCase()
        );

        if (duplicate) {
          throw new Error("This school already exists.");
        }

        const prefix = `SCH-${data.stateId}-`;

        const lastNumber = schools
          .filter((school) =>
            school.schoolCode.startsWith(prefix)
          )
          .reduce(
            (max, school) =>
              Math.max(
                max,
                Number(school.schoolCode.split("-").pop()) || 0
              ),
            0
          );

        const now = new Date().toISOString();

        const school: School = {
          ...data,

          id: crypto.randomUUID(),

          schoolCode:
            `${prefix}${String(lastNumber + 1).padStart(4, "0")}`,

          createdAt: now,
          updatedAt: now,
          createdBy: admin.fullName,
          deletedAt: null,
        };

        set((state) => ({
          schools: [school, ...state.schools],
        }));

        return school;
      },

      updateSchool: (id, values, admin) => {
        const data = schoolSchema.parse(values);

        const school = get().schools.find(
          (item) => item.id === id && !item.deletedAt
        );

        if (!school || !canAccessState(admin, school.stateId)) {
          throw new Error("School unavailable.");
        }

        if (data.stateId !== school.stateId) {
          throw new Error("School state cannot be changed.");
        }

        const duplicate = get().schools.some(
          (item) =>
            item.id !== id &&
            !item.deletedAt &&
            item.stateId === data.stateId &&
            item.name.toLowerCase() === data.name.toLowerCase() &&
            item.lga.toLowerCase() === data.lga.toLowerCase()
        );

        if (duplicate) {
          throw new Error("A similar school already exists.");
        }

        const now = new Date().toISOString();

        const identityChanged =
          school.name !== data.name ||
          school.address !== data.address ||
          school.lga !== data.lga ||
          school.schoolType !== data.schoolType;

        set((state) => ({
          schools: state.schools.map((item) =>
            item.id === id
              ? { ...item, ...data, updatedAt: now }
              : item
          ),

          // Keep existing participant school information synchronized.
          participants: state.participants.map((participant) =>
            participant.schoolId === id && !participant.deletedAt
              ? {
                ...participant,
                schoolName: data.name,
                schoolAddress: data.address,
                updatedAt: now,

                ...(identityChanged
                  ? {
                    verificationStatus: "PENDING" as const,
                    verificationRemarks: "",
                    verifiedAt: null,
                    verifiedBy: null,
                  }
                  : {}),
              }
              : participant
          ),
        }));
      },

      deleteSchool: (id, admin) => {
        const school = get().schools.find(
          (item) => item.id === id && !item.deletedAt
        );

        if (!school || !canAccessState(admin, school.stateId)) {
          throw new Error("School unavailable.");
        }

        const hasParticipants = get().participants.some(
          (participant) =>
            participant.schoolId === id &&
            !participant.deletedAt
        );

        if (hasParticipants) {
          throw new Error(
            "This school cannot be archived while it has active participants."
          );
        }

        const now = new Date().toISOString();

        set((state) => ({
          schools: state.schools.map((item) =>
            item.id === id
              ? {
                ...item,
                deletedAt: now,
                updatedAt: now,
              }
              : item
          ),
        }));
      },


      saveFingerprint: (participantId, capture, admin) => {
        const participant = get().participants.find(
          (p) => p.id === participantId && !p.deletedAt
        );

        if (
          !participant ||
          !canAccessState(admin, participant.stateId)
        ) {
          throw new Error("Participant unavailable.");
        }

        if (
          !capture.simulated ||
          capture.capturedBy !== admin.id ||
          !["LEFT", "RIGHT"].includes(capture.position)
        ) {
          throw new Error("Invalid demonstration capture.");
        }

        const existing = get().biometricEnrollments.find(
          (item) => item.participantId === participantId
        );

        const now = new Date().toISOString();

        const enrollment: BiometricEnrollment = {
          participantId,
          stateId: participant.stateId,

          leftThumb:
            capture.position === "LEFT"
              ? capture
              : existing?.leftThumb ?? null,

          rightThumb:
            capture.position === "RIGHT"
              ? capture
              : existing?.rightThumb ?? null,

          updatedAt: now,
        };

        const exemption = get().biometricExemptions.find(
          (item) =>
            item.participantId === participantId &&
            item.status !== "REJECTED"
        );

        if (exemption) {
          throw new Error(
            "Resolve the active biometric exemption before capturing fingerprints."
          );
        }

        const biometricStatus = getBiometricStatus(enrollment);

        set((state) => ({
          biometricEnrollments: [
            ...state.biometricEnrollments.filter(
              (item) => item.participantId !== participantId
            ),
            enrollment,
          ],

          participants: state.participants.map((p) =>
            p.id === participantId
              ? {
                ...p,
                biometricStatus,
                verificationStatus: "PENDING" as const,
                verificationRemarks: "",
                verifiedAt: null,
                verifiedBy: null,
                updatedAt: now,
              }
              : p
          ),
        }));
      },

      requestBiometricExemption: (
        participantId,
        reason,
        description,
        evidenceReference,
        admin
      ) => {
        const participant = get().participants.find(
          (p) => p.id === participantId && !p.deletedAt
        );

        if (
          !participant ||
          !canAccessState(admin, participant.stateId)
        ) {
          throw new Error("Participant unavailable.");
        }

        if (
          ![
            "PHYSICAL_LIMITATION",
            "PERSISTENT_CAPTURE_FAILURE",
            "OTHER",
          ].includes(reason)
        ) {
          throw new Error("Invalid exemption reason.");
        }

        if (description.trim().length < 10) {
          throw new Error(
            "Provide a detailed exemption explanation."
          );
        }

        if (!evidenceReference.trim()) {
          throw new Error("Supporting evidence is required.");
        }

        const enrollment = get().biometricEnrollments.find(
          (item) => item.participantId === participantId
        );

        if (enrollment?.leftThumb && enrollment?.rightThumb) {
          throw new Error(
            "This participant has completed biometric enrolment."
          );
        }

        const activeRequest = get().biometricExemptions.some(
          (item) =>
            item.participantId === participantId &&
            item.status !== "REJECTED"
        );

        if (activeRequest) {
          throw new Error(
            "An active exemption already exists."
          );
        }

        const now = new Date().toISOString();

        const exemption: BiometricExemption = {
          id: crypto.randomUUID(),
          participantId,
          stateId: participant.stateId,

          reason,
          description: description.trim(),
          evidenceReference: evidenceReference.trim(),

          status: "PENDING",

          requestedBy: admin.id,
          requestedAt: now,

          reviewedBy: null,
          reviewedAt: null,
          reviewRemarks: "",
        };

        set((state) => ({
          biometricExemptions: [
            exemption,
            ...state.biometricExemptions,
          ],

          participants: state.participants.map((p) =>
            p.id === participantId
              ? {
                ...p,
                biometricStatus: "EXEMPTION_PENDING" as const,
                verificationStatus: "PENDING" as const,
                verificationRemarks: "",
                verifiedAt: null,
                verifiedBy: null,
                updatedAt: now,
              }
              : p
          ),
        }));
      },


      reviewBiometricExemption: (
        exemptionId,
        decision,
        remarks,
        admin
      ) => {
        const exemption = get().biometricExemptions.find(
          (item) => item.id === exemptionId
        );

        if (!exemption || exemption.status !== "PENDING") {
          throw new Error("Exemption request unavailable.");
        }

        if (!["APPROVED", "REJECTED"].includes(decision)) {
          throw new Error("Invalid exemption decision.");
        }

        const participant = get().participants.find(
          (p) =>
            p.id === exemption.participantId &&
            !p.deletedAt
        );

        if (
          !participant ||
          participant.stateId !== exemption.stateId ||
          !canVerifyParticipant(admin, participant.stateId)
        ) {
          throw new Error(
            "Only the assigned state administrator can review this exemption."
          );
        }

        if (!remarks.trim()) {
          throw new Error("Review remarks are required.");
        }

        const now = new Date().toISOString();

        const reviewedExemption: BiometricExemption = {
          ...exemption,
          status: decision,
          reviewedBy: admin.id,
          reviewedAt: now,
          reviewRemarks: remarks.trim(),
        };

        const enrollment = get().biometricEnrollments.find(
          (item) =>
            item.participantId === exemption.participantId
        );

        const biometricStatus = getBiometricStatus(
          enrollment,
          reviewedExemption
        );

        set((state) => ({
          biometricExemptions:
            state.biometricExemptions.map((item) =>
              item.id === exemptionId
                ? reviewedExemption
                : item
            ),

          participants: state.participants.map((p) =>
            p.id === exemption.participantId
              ? {
                ...p,
                biometricStatus,
                verificationStatus: "PENDING" as const,
                verificationRemarks: "",
                verifiedAt: null,
                verifiedBy: null,
                updatedAt: now,
              }
              : p
          ),
        }));
      },


      reviewParticipant: (
        participantId,
        decision,
        checklist,
        remarks,
        admin
      ) => {
        const participant = get().participants.find(
          (p) => p.id === participantId && !p.deletedAt
        );

        if (!participant) {
          throw new Error("Participant unavailable.");
        }

        if (!canVerifyParticipant(admin, participant.stateId)) {
          throw new Error(
            "Only the assigned state administrator can verify this participant."
          );
        }

        if (
          ![
            "VERIFIED",
            "REJECTED",
            "CORRECTION_REQUIRED",
          ].includes(decision)
        ) {
          throw new Error("Invalid verification decision.");
        }

        if (participant.verificationStatus === "VERIFIED") {
          throw new Error(
            "Verified records must be reopened through an authorized correction workflow."
          );
        }

        if (
          decision !== "VERIFIED" &&
          !remarks.trim()
        ) {
          throw new Error(
            "Provide a reason for rejection or correction."
          );
        }

        const enrollment = get().biometricEnrollments.find(
          (item) => item.participantId === participantId
        );

        const exemption = get().biometricExemptions.find(
          (item) => item.participantId === participantId
        );

        const biometricStatus = getBiometricStatus(
          enrollment,
          exemption
        );

        if (decision === "VERIFIED") {
          const checklistComplete =
            VERIFICATION_CHECKLIST_ITEMS.every(
              ({ key }) => checklist[key] === true
            );
          if (
            !participant.passportPhoto.startsWith("indexeddb:") ||
            !participant.passportPhoto.slice("indexeddb:".length)
          ) {
            throw new Error(
              "A valid passport photograph reference is required."
            );
          }
          if (!checklistComplete) {
            throw new Error(
              "Complete every verification checklist item."
            );
          }

          if (
            biometricStatus !== "ENROLLED" &&
            biometricStatus !== "EXEMPTED"
          ) {
            throw new Error(
              "Complete biometric enrolment or obtain an approved exemption."
            );
          }

          const school = get().schools.find(
            (item) =>
              item.id === participant.schoolId &&
              item.stateId === participant.stateId &&
              !item.deletedAt
          );

          if (!school) {
            throw new Error(
              "The participant must belong to an active registered school."
            );
          }

          const signedFormId = getDocumentId(
            participant.signedForm
          );

          const signedFormRecord =
            get().documents.find(
              (document) =>
                document.id === signedFormId &&
                document.participantId ===
                participant.id &&
                document.type ===
                "SIGNED_REGISTRATION_FORM" &&
                document.reference ===
                participant.signedForm
            );

          if (!signedFormRecord) {
            throw new Error(
              "A valid signed registration form is required."
            );
          }
        }

        const now = new Date().toISOString();

        const record: VerificationRecord = {
          id: crypto.randomUUID(),

          participantId,
          stateId: participant.stateId,

          previousStatus: participant.verificationStatus,
          decision,

          checklist: { ...checklist },
          remarks: remarks.trim(),

          reviewedBy: admin.id,
          reviewerName: admin.fullName,
          reviewedAt: now,
        };

        set((state) => ({
          verificationRecords: [
            record,
            ...state.verificationRecords,
          ],

          participants: state.participants.map((p) =>
            p.id === participantId
              ? {
                ...p,
                biometricStatus,
                verificationStatus: decision,
                verificationRemarks: remarks.trim(),

                verifiedAt:
                  decision === "VERIFIED" ? now : null,

                verifiedBy:
                  decision === "VERIFIED" ? admin.id : null,

                updatedAt: now,
              }
              : p
          ),
        }));
      },


      importParticipants: (fileName, rows, admin) => {
        if (!rows.length) {
          throw new Error("There are no participant records to import.");
        }

        if (rows.length > 2000) {
          throw new Error("Maximum import size is 2,000 participants.");
        }

        if (!rows.some((row) => row.status === "VALID")) {
          throw new Error("There are no valid participants to import.");
        }

        const results: ImportRow[] = rows.map((row) => {
          if (row.status !== "VALID" || !row.data) {
            return row;
          }

          try {
            // Reuse our existing registration method.
            const participant = get().addParticipant(
              row.data,
              admin
            );

            return {
              ...row,

              status: "IMPORTED" as const,
              registrationId: participant.registrationId,
              errors: [],
            };
          } catch (error) {
            return {
              ...row,

              status: "FAILED" as const,

              errors: [
                error instanceof Error
                  ? error.message
                  : "Unable to register participant.",
              ],
            };
          }
        });

        const successfulRows = results.filter(
          (row) => row.status === "IMPORTED"
        ).length;

        const failedRows = results.length - successfulRows;

        const status: ImportJob["status"] =
          successfulRows === 0
            ? "FAILED"
            : failedRows > 0
              ? "PARTIALLY_COMPLETED"
              : "COMPLETED";

        const job: ImportJob = {
          id: crypto.randomUUID(),

          fileName,

          totalRows: results.length,
          successfulRows,
          failedRows,

          status,

          stateId:
            admin.role === "STATE_ADMIN"
              ? admin.stateId
              : null,

          importedBy: admin.id,
          importedByName: admin.fullName,

          importedAt: new Date().toISOString(),
        };

        set((state) => ({
          importJobs: [
            job,
            ...state.importJobs,
          ],
        }));

        return {
          rows: results,
          job,
        };
      },


      updateParticipantPhoto: (
        participantId,
        photoReference,
        expectedReference,
        admin
      ) => {
        const participant = get().participants.find(
          (item) =>
            item.id === participantId &&
            !item.deletedAt
        );

        if (
          !participant ||
          !canAccessState(admin, participant.stateId)
        ) {
          throw new Error("Participant unavailable.");
        }

        if (
          !photoReference.startsWith("indexeddb:") ||
          !photoReference.slice("indexeddb:".length)
        ) {
          throw new Error("Invalid photograph reference.");
        }

        if (
          participant.passportPhoto !== expectedReference
        ) {
          throw new Error(
            "The photograph has changed. Refresh and try again."
          );
        }

        const now = new Date().toISOString();

        set((state) => ({
          participants: state.participants.map(
            (item) =>
              item.id === participantId
                ? {
                  ...item,

                  passportPhoto: photoReference,

                  // Preserve biometric enrolment.
                  biometricStatus: item.biometricStatus,

                  // New evidence requires another review.
                  verificationStatus: "PENDING" as const,
                  verificationRemarks: "",
                  verifiedAt: null,
                  verifiedBy: null,

                  updatedAt: now,
                }
                : item
          ),

          activities: [
            {
              id: crypto.randomUUID(),

              action: "PHOTO_UPLOAD" as const,

              description: `${participant.passportPhoto
                ? "Replaced"
                : "Uploaded"
                } passport photograph for ${participant.firstName
                } ${participant.surname}`,

              participantId,

              stateId: participant.stateId,

              performedBy: admin.fullName,

              createdAt: now,
            },

            ...state.activities,
          ],
        }));
      },


      addPhotoUploadJob: (job, admin) => {
        if (job.uploadedBy !== admin.id) {
          throw new Error(
            "Invalid upload administrator."
          );
        }

        if (
          admin.role === "STATE_ADMIN" &&
          job.stateId !== admin.stateId
        ) {
          throw new Error(
            "Invalid upload jurisdiction."
          );
        }

        set((state) => ({
          photoUploadJobs: [
            job,
            ...state.photoUploadJobs,
          ],
        }));
      },


      saveParticipantDocumentRecord: (
        document,
        expectedReference,
        admin
      ) => {
        const participant = get().participants.find(
          (item) =>
            item.id === document.participantId &&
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

        if (
          document.stateId !== participant.stateId ||
          document.registrationId !==
          participant.registrationId ||
          document.uploadedBy !== admin.id
        ) {
          throw new Error(
            "Invalid document metadata."
          );
        }

        if (
          getDocumentId(document.reference) !==
          document.id
        ) {
          throw new Error(
            "Invalid document reference."
          );
        }

        if (
          get().documents.some(
            (item) => item.id === document.id
          )
        ) {
          throw new Error(
            "Document already exists."
          );
        }

        const isSignedForm =
          document.type ===
          "SIGNED_REGISTRATION_FORM";

        if (
          !isSignedForm &&
          document.type !==
          "BIOMETRIC_EXEMPTION_EVIDENCE"
        ) {
          throw new Error(
            "Unsupported document type."
          );
        }

        if (isSignedForm) {
          if (
            participant.signedForm !==
            expectedReference
          ) {
            throw new Error(
              "The signed form has changed. Please try again."
            );
          }
        } else {
          const activeExemption =
            get().biometricExemptions.find(
              (item) =>
                item.participantId ===
                participant.id &&
                (
                  item.status === "PENDING" ||
                  item.status === "APPROVED"
                )
            );

          if (activeExemption) {
            throw new Error(
              "Evidence attached to an active exemption cannot be replaced."
            );
          }

          const latestEvidence =
            get().documents.find(
              (item) =>
                item.participantId ===
                participant.id &&
                item.type ===
                "BIOMETRIC_EXEMPTION_EVIDENCE"
            );

          if (
            (latestEvidence?.reference ?? "") !==
            expectedReference
          ) {
            throw new Error(
              "The exemption evidence has changed."
            );
          }
        }

        const now = new Date().toISOString();

        set((state) => ({
          documents: [
            document,
            ...state.documents,
          ],

          participants: isSignedForm
            ? state.participants.map(
              (item) =>
                item.id === participant.id
                  ? {
                    ...item,

                    signedForm:
                      document.reference,

                    biometricStatus:
                      item.biometricStatus,

                    verificationStatus:
                      "PENDING" as const,

                    verificationRemarks: "",
                    verifiedAt: null,
                    verifiedBy: null,

                    updatedAt: now,
                  }
                  : item
            )
            : state.participants,

          activities: [
            {
              id: crypto.randomUUID(),

              action:
                "DOCUMENT_UPLOAD" as const,

              description: `${expectedReference
                ? "Replaced"
                : "Uploaded"
                } ${isSignedForm
                  ? "signed registration form"
                  : "biometric exemption evidence"
                } for ${participant.firstName} ${participant.surname
                }`,

              participantId: participant.id,
              stateId: participant.stateId,

              performedBy: admin.fullName,
              createdAt: now,
            },

            ...state.activities,
          ],
        }));
      },

      addExportJob: (job, admin) => {
        if (job.exportedBy !== admin.id) {
          throw new Error(
            "Invalid export administrator."
          );
        }

        if (
          admin.role === "STATE_ADMIN" &&
          (
            !admin.stateId ||
            job.stateId !== admin.stateId
          )
        ) {
          throw new Error(
            "Unauthorized export jurisdiction."
          );
        }

        set((state) => ({
          exportJobs: [
            job,
            ...state.exportJobs,
          ],
        }));
      },

      resetDemoData: () =>
        set({
          participants: mockParticipants.map((p) => ({
            ...p,
            biometricStatus: "NOT_ENROLLED" as const,
            verificationStatus: "PENDING" as const,
            verificationRemarks: "",
            verifiedAt: null,
            verifiedBy: null,
          })),

          schools: mockSchools,
          activities: [],

          biometricEnrollments: [],
          biometricExemptions: [],
          verificationRecords: [],

          importJobs: [],
          photoUploadJobs: [],
          documents: [],
          exportJobs: [],
        }),
    }),



    {
      name: "npcms-demo-store-v1",
      version: 2,
      skipHydration: true,

      migrate: (persistedState, version) => {
        const oldState = persistedState as {
          participants?: Participant[];
          schools?: School[];
          activities?: ActivityLog[];
        };

        if (version < 2) {
          const schools = [
            ...(oldState.schools ?? mockSchools),
          ];

          const participants = (
            oldState.participants ?? mockParticipants
          ).map((participant) => {
            let school = schools.find(
              (item) =>
                !item.deletedAt &&
                item.stateId === participant.stateId &&
                (
                  item.id === participant.schoolId ||
                  item.name.trim().toLowerCase() ===
                  participant.schoolName.trim().toLowerCase()
                )
            );

            // Preserve schools created through the previous
            // free-text participant registration form.
            if (!school) {
              const prefix = `SCH-${participant.stateId}-`;

              const lastNumber = schools
                .filter((item) =>
                  item.schoolCode.startsWith(prefix)
                )
                .reduce(
                  (max, item) =>
                    Math.max(
                      max,
                      Number(item.schoolCode.split("-").pop()) || 0
                    ),
                  0
                );

              school = {
                id: `legacy-school-${participant.id}`,

                schoolCode:
                  `${prefix}${String(lastNumber + 1).padStart(4, "0")}`,

                name: participant.schoolName,
                stateId: participant.stateId,

                address: participant.schoolAddress,
                lga: "Not specified",
                schoolType: "PUBLIC",

                principalName: "",
                contactPerson: "",
                phone: "",
                email: "",

                createdAt: participant.createdAt,
                updatedAt: participant.updatedAt,
                createdBy: participant.createdBy,

                deletedAt: null,
              };

              schools.push(school);
            }

            return {
              ...participant,
              schoolId: school.id,
              schoolName: school.name,
              schoolAddress: school.address,
            };
          });

          return {
            ...oldState,
            schools,
            participants,
            activities: oldState.activities ?? [],
          };
        }

        return persistedState;
      },
    }



  )
);
