import type {
  ParticipantFormValues,
} from "@/features/participants/schemas/participant.schema";

export interface ImportColumn {
  header: string;
  key: keyof ParticipantFormValues | "schoolCode";
  width: number;
}

export const IMPORT_COLUMNS: ImportColumn[] = [
  { header: "Surname", key: "surname", width: 22 },
  { header: "First Name", key: "firstName", width: 22 },
  { header: "Other Names", key: "otherNames", width: 22 },
  { header: "Nickname", key: "nickname", width: 18 },
  { header: "Date of Birth", key: "dateOfBirth", width: 18 },
  { header: "Gender", key: "gender", width: 16 },
  { header: "Nationality", key: "nationality", width: 20 },
  { header: "Place of Birth", key: "placeOfBirth", width: 22 },
  { header: "NIN", key: "nin", width: 20 },
  { header: "Email", key: "email", width: 30 },
  { header: "Phone Number", key: "phone", width: 22 },
  { header: "State Code", key: "stateId", width: 16 },
  { header: "School Code", key: "schoolCode", width: 22 },
  { header: "Admission Number", key: "admissionNumber", width: 24 },
  { header: "Year Admitted", key: "yearAdmitted", width: 18 },
  { header: "Hobbies", key: "hobbies", width: 30 },
  { header: "Height (cm)", key: "height", width: 16 },
  { header: "Weight (kg)", key: "weight", width: 16 },
  { header: "Shoe Size", key: "shoeSize", width: 14 },
  { header: "Shirt Size", key: "shirtSize", width: 14 },
  // { header: "Position", key: "position", width: 22 },
  // { header: "Jersey Number", key: "jerseyNumber", width: 18 },
];

export const MAX_IMPORT_FILE_SIZE = 5 * 1024 * 1024;

export const MAX_IMPORT_ROWS = 2000;
