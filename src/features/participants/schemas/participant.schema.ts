
import { z } from "zod";
// import { NIGERIAN_STATES } from "@/constants/states";

export const participantSchema = z.object({
  // Personal information
  surname: z.string().trim().min(2, "Enter surname"),
  firstName: z.string().trim().min(2, "Enter first name"),
  otherNames: z.string(),
  nickname: z.string(),

  dateOfBirth: z.string().refine(
    (value) =>
      value !== "" &&
      !Number.isNaN(Date.parse(value)) &&
      new Date(value) < new Date(),
    "Enter a valid date of birth"
  ),

  gender: z.enum(["MALE", "FEMALE"]),
  nationality: z.string().min(2, "Enter nationality"),
  placeOfBirth: z.string().min(2, "Enter place of birth"),

  nin: z.string().regex(
    /^(\d{11})?$/,
    "NIN must contain 11 digits"
  ),

  email: z.union([
    z.string().email("Enter a valid email"),
    z.literal(""),
  ]),

  phone: z.string().regex(
    /^(\+?\d{10,15})?$/,
    "Enter a valid phone number"
  ),

  // School information
  stateId: z.string().uuid(
    "Select a valid state"
  ),

  schoolName: z.string().trim().min(2, "Enter school name"),

  schoolId: z.string().uuid(
    "Select a registered school"
  ),

  schoolAddress: z.string().trim().min(5, "Enter school address"),

  admissionNumber: z.string().trim().min(1, "Enter admission number"),

  yearAdmitted: z.string().refine(
    (value) =>
      /^\d{4}$/.test(value) &&
      Number(value) >= 1990 &&
      Number(value) <= new Date().getFullYear(),
    "Enter a valid admission year"
  ),

  // Sports information
  hobbies: z.string(),

  height: z.string().refine(
    (value) => Number(value) > 0 && Number(value) <= 250,
    "Enter height in centimetres"
  ),

  weight: z.string().refine(
    (value) => Number(value) > 0 && Number(value) <= 300,
    "Enter weight in kilograms"
  ),

  shoeSize: z.string().min(1, "Enter shoe size"),
  // shirtSize: z.enum(["XS", "S", "M", "L", "XL", "XXL"]),
  shirtSize: z.enum(["XS", "S", "M", "L", "XL", "XXL"]).or(
    z.literal("")
  ),

  // position: z.enum([
  //   "GOALKEEPER",
  //   "DEFENDER",
  //   "MIDFIELDER",
  //   "FORWARD",
  // ]),

  // jerseyNumber: z.string().refine(
  //   (value) =>
  //     /^\d{1,2}$/.test(value) &&
  //     Number(value) >= 1 &&
  //     Number(value) <= 99,
  //   "Enter a jersey number between 1 and 99"
  // ),

  sportEntries: z.array(
    z.object({
      sportId: z.string().uuid(),

      eventId: z.string().uuid().nullable(),

      attributes: z.record(
        z.string(),
        z.unknown()
      ),
    })
  ),


  // Temporary document references
  passportPhoto: z.string(),
  signedForm: z.string(),
});

export type ParticipantFormValues = z.infer<
  typeof participantSchema
>;

export const participantDefaults: ParticipantFormValues = {
  surname: "",
  firstName: "",
  otherNames: "",
  nickname: "",
  dateOfBirth: "",
  gender: "MALE",
  nationality: "Nigerian",
  placeOfBirth: "",
  nin: "",
  email: "",
  phone: "",
  stateId: "",
  schoolName: "",
  schoolId: "",
  schoolAddress: "",
  admissionNumber: "",
  yearAdmitted: "",
  hobbies: "",
  height: "",
  weight: "",
  shoeSize: "",
  shirtSize: "",
  sportEntries: [],
  // position: "MIDFIELDER",
  // jerseyNumber: "",
  passportPhoto: "",
  signedForm: "",
};
