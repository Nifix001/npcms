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

interface NPCMSStore {
  participants: Participant[];
  activities: ActivityLog[];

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

export const useNPCMSStore = create<NPCMSStore>()(
  persist(
    (set, get) => ({
      participants: mockParticipants,
      schools: mockSchools,
      activities: [],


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

                // Updated records require another review.
                verificationStatus: "PENDING",
                verificationRemarks: "",
                verifiedAt: null,
                verifiedBy: null,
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


      resetDemoData: () =>
        set({
          participants: mockParticipants,
          activities: [],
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
