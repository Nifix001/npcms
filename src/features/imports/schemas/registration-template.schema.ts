import { z } from "zod";

export const registrationTemplateInputSchema = z.object({
  stateId: z
    .string()
    .uuid("A valid state identifier is required."),

  editionId: z
    .string()
    .uuid("A valid championship edition is required."),
}).strict();

export type RegistrationTemplateInputValues =
  z.infer<typeof registrationTemplateInputSchema>;
