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

      stateId: z.string().uuid(
        "Select a valid state"
      ),

      schoolId: z.string().uuid(
        "Select a registered school"
      ),

      // Sensitive information remains disabled until
      // protected storage has been implemented.

      nin: z.string()
        .max(0, "NIN collection is not yet available")
        .optional(),

      passportPhoto: z.string()
        .max(0, "Passport photo uploads are not yet available")
        .optional(),

      signedForm: z.string()
        .max(0, "Signed document uploads are not yet available")
        .optional(),
    });

export type ParticipantDatabaseInput =
  z.infer<typeof participantDatabaseSchema>;