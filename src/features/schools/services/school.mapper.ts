import type {
  SchoolRow,
} from "../types/school-database.types";

export function mapSchool(row: SchoolRow) {
  return {
    id: row.id,
    stateId: row.state_id,
    schoolCode: row.school_code,
    name: row.name,
    lga: row.lga,
    address: row.address,
    schoolType: row.school_type,
    principalName: row.principal_name ?? "",
    contactPerson: row.contact_person ?? "",
    phone: row.phone ?? "",
    email: row.email ?? "",
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}