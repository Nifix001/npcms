
import { z } from "zod";
import { NIGERIAN_STATES } from "@/constants/states";

export const schoolSchema = z.object({
  name: z.string().trim().min(3, "Enter school name"),

  stateId: z.string().refine(
    (value) =>
      NIGERIAN_STATES.some((state) => state.code === value),
    "Select a valid state"
  ),

  lga: z.string().trim().min(2, "Enter local government area"),

  address: z.string().trim().min(5, "Enter school address"),

  schoolType: z.enum(["PUBLIC", "PRIVATE"]),

  principalName: z.string(),

  contactPerson: z.string(),

  phone: z.string().regex(
    /^(\+?\d{10,15})?$/,
    "Enter a valid phone number"
  ),

  email: z.union([
    z.string().email("Enter a valid email"),
    z.literal(""),
  ]),
});

export type SchoolFormValues = z.infer<typeof schoolSchema>;

export const schoolDefaults: SchoolFormValues = {
  name: "",
  stateId: "",
  lga: "",
  address: "",
  schoolType: "PUBLIC",
  principalName: "",
  contactPerson: "",
  phone: "",
  email: "",
};
