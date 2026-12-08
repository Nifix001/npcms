import { z } from "zod";

export const schoolDatabaseSchema = z.object({
  stateId: z.string().uuid(),

  name: z.string().trim().min(3).max(200),

  lga: z.string().trim().min(2).max(100),

  address: z.string().trim().min(5).max(500),

  schoolType: z.enum(["PUBLIC", "PRIVATE"]),

  principalName: z.string().trim().max(150),

  contactPerson: z.string().trim().max(150),

  phone: z.string().trim().refine(
    (value) =>
      value === "" || /^\+?\d{10,15}$/.test(value),
    "Invalid phone number"
  ),

  email: z.union([
    z.literal(""),
    z.string().trim().email().max(254),
  ]),
});

export type SchoolDatabaseInput = z.infer<
  typeof schoolDatabaseSchema
>;