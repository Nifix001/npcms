import type {
  Database,
} from "@/types/database.types";

export type SchoolRow =
  Database["public"]["Tables"]["schools"]["Row"];

export type SchoolInsert =
  Database["public"]["Tables"]["schools"]["Insert"];

export type SchoolUpdate =
  Database["public"]["Tables"]["schools"]["Update"];

export type SchoolType =
  Database["public"]["Enums"]["school_type"];

export type SchoolRegistrationInput = Pick<
  SchoolInsert,
  | "state_id"
  | "name"
  | "lga"
  | "address"
  | "school_type"
  | "principal_name"
  | "contact_person"
  | "phone"
  | "email"
>;

export type SchoolUpdateInput = Pick<
  SchoolUpdate,
  | "name"
  | "lga"
  | "address"
  | "school_type"
  | "principal_name"
  | "contact_person"
  | "phone"
  | "email"
>;