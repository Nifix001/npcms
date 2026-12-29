export const PARTICIPANT_AUDITABLE_FIELDS = [
  "admission_number",
  "date_of_birth",
  "email",
  "first_name",
  "gender",
  "hobbies",
  "nationality",
  "nickname",
  "other_names",
  "phone",
  "place_of_birth",
  "school_id",
  "surname",
  "year_admitted",
] as const;


export const SCHOOL_AUDITABLE_FIELDS = [
  "address",
  "contact_person",
  "email",
  "lga",
  "name",
  "phone",
  "principal_name",
  "school_type",
] as const;


export const RESOURCE_ARCHIVE_FIELDS = [
  "deleted_at",
  "deleted_by",
] as const;


export type ParticipantAuditableField =
  (typeof PARTICIPANT_AUDITABLE_FIELDS)[number];


export type SchoolAuditableField =
  (typeof SCHOOL_AUDITABLE_FIELDS)[number];


export type ResourceAuditType =
  | "participant"
  | "school";


export const RESOURCE_AUDIT_EVENTS = {

  participant: {

    created: "PARTICIPANT_CREATED",

    updated: "PARTICIPANT_UPDATED",

    archived: "PARTICIPANT_ARCHIVED",

  },

  school: {

    created: "SCHOOL_CREATED",

    updated: "SCHOOL_UPDATED",

    archived: "SCHOOL_ARCHIVED",

  },

} as const;


export const RESOURCE_AUDIT_FIELD_LABELS: Readonly<
  Record<string, string>
> = {

  admission_number: "Admission number",

  date_of_birth: "Date of birth",

  email: "Email address",

  first_name: "First name",

  gender: "Gender",

  hobbies: "Hobbies",

  nationality: "Nationality",

  nickname: "Nickname",

  other_names: "Other names",

  phone: "Phone number",

  place_of_birth: "Place of birth",

  school_id: "School",

  surname: "Surname",

  year_admitted: "Year admitted",

  address: "Address",

  contact_person: "Contact person",

  lga: "Local government area",

  name: "School name",

  principal_name: "Principal name",

  school_type: "School type",

  deleted_at: "Archive timestamp",

  deleted_by: "Archived by",

};