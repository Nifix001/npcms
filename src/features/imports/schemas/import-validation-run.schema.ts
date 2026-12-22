import { z } from "zod";

import { createImportJobSchema } from "@/features/bulk-management/schemas/bulk-management.schema";

import { IMPORT_PERSISTENCE_LIMITS } from "../constants/import-validation-persistence.constants";
import { importValidationRequestSchema } from "./import-validation.schema";

export const importValidationRunSchema = z.object({
  fileName: createImportJobSchema.shape.fileName,
  registration: importValidationRequestSchema,
}).strict();

export const startImportValidationSchema = createImportJobSchema.extend({
  totalRows: z.number().int().min(1).max(IMPORT_PERSISTENCE_LIMITS.MAX_PARTICIPANTS),
  inputHash: z.string().regex(/^[a-f0-9]{64}$/),
}).strict();

export type ImportValidationRunInput = z.input<typeof importValidationRunSchema>;
