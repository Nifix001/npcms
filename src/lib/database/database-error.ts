interface DatabaseError {
  code?: string;
  message?: string;
}

export function getDatabaseErrorMessage(
  error: DatabaseError
): string {
  switch (error.code) {
    case "23505":
      return "A record with these details already exists.";

    case "23503":
      return "A related database record is invalid or unavailable.";

    case "23514":
    case "23502":
    case "22023":
      return "The supplied information is invalid.";

    case "42501":
      return "You are not authorized to perform this operation.";

    case "55000":
      return "This operation is not permitted in the current record state.";

    case "PGRST116":
      return "The requested record is unavailable.";

    default:
      return "The database operation could not be completed.";
  }
}

export function throwDatabaseError(
  error: DatabaseError
): never {
  console.error("NPCMS database error:", error.code);

  throw new Error(getDatabaseErrorMessage(error));
}