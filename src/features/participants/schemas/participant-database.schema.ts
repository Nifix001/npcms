
import { z } from "zod";

import {
  participantSchema,
} from "./participant.schema";

const sportEntrySchema = z.object({
  sportId: z.string().uuid(),

  eventId: z.string().uuid().nullable(),

  attributes: z.record(
    z.string(),
    z.unknown()
  ),
});

const participantBaseSchema = participantSchema.omit({
  stateId: true,
  schoolId: true,
  schoolName: true,
  schoolAddress: true,
  nin: true,
  passportPhoto: true,
  signedForm: true,
});

const participantDatabaseFields = {
  editionId: z.string().uuid(),

  stateId: z.string().uuid(
    "Select a valid state"
  ),

  schoolId: z.string().uuid(
    "Select a registered school"
  ),

  nin: z.string().regex(
    /^$|^\d{11}$/,
    "NIN must contain exactly 11 digits"
  ),

  sportEntries: z.array(
    sportEntrySchema
  ).min(
    1,
    "Select at least one sport"
  ),
};

export const participantDatabaseSchema =
  participantBaseSchema.extend(
    participantDatabaseFields
  );

export const participantUpdateDatabaseSchema =
  participantBaseSchema.extend({
    ...participantDatabaseFields,

    // Empty means retain the existing protected NIN.
    nin: z.string().regex(
      /^$|^\d{11}$/,
      "NIN must contain exactly 11 digits"
    ),
  });

export type ParticipantDatabaseInput =
  z.infer<typeof participantDatabaseSchema>;

export type ParticipantUpdateDatabaseInput =
  z.infer<typeof participantUpdateDatabaseSchema>;
