import { z } from "zod";

import {
  participantSchema,
} from "./participant.schema";

export const participantDatabaseSchema =
  participantSchema
    .omit({
      stateId: true,
      schoolId: true,
      schoolName: true,
      schoolAddress: true,
      nin: true,
      passportPhoto: true,
      signedForm: true,
    })
    .extend({
      editionId: z.string().uuid(),
      stateId: z.string().uuid(),
      schoolId: z.string().uuid(),
    })
    .strict();

export type ParticipantDatabaseInput =
  z.infer<typeof participantDatabaseSchema>;