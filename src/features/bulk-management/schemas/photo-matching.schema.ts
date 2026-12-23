import { z } from "zod";

export const photoMatchingContextSchema = z
  .object({
    stateId: z.string().uuid(),

    editionId: z.string().uuid(),

    importJobId: z
      .string()
      .uuid()
      .nullable()
      .optional(),
  })
  .strict();