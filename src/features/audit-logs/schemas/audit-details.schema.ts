import { z } from "zod";

import {
  auditListRecordSchema,
} from "./audit-query.schema";

import {
  AUDIT_QUERY_SOURCES,
} from "../constants/audit-query.constants";

import {
  AUDIT_EXPORT_FORMATS,
} from "../constants/audit-details.constants";

const countValue = z.number()
  .int()
  .nonnegative()
  .max(999999999999);

const codeValue = z.string()
  .regex(/^[A-Z0-9_]{1,64}$/);

export const auditDetailsMetadataSchema = z.object({

  recordCount: countValue.optional(),

  successCount: countValue.optional(),

  failureCount: countValue.optional(),

  skippedCount: countValue.optional(),

  durationMs: countValue.optional(),

  previousVersion: countValue.optional(),

  newVersion: countValue.optional(),

  previousStatus: codeValue.optional(),

  newStatus: codeValue.optional(),

  status: codeValue.optional(),

  reasonCode: codeValue.optional(),

  errorCode: codeValue.optional(),

  format: codeValue.optional(),

  source: codeValue.optional(),

  scope: codeValue.optional(),

  documentType: codeValue.optional(),

  biometricType: codeValue.optional(),

  jobId: z.uuid().nullable().optional(),

  previousStateId: z.uuid().nullable().optional(),

  newStateId: z.uuid().nullable().optional(),

  reused: z.boolean().optional(),

  bulk: z.boolean().optional(),

  previousActive: z.boolean().optional(),

  newActive: z.boolean().optional(),

}).strict();

export const auditEventIdentifierSchema = z.object({

  source: z.enum(AUDIT_QUERY_SOURCES),

  id: z.uuid(),

});

export const auditEventDetailsSchema =
  auditListRecordSchema.extend({

    requestId: z.uuid().nullable(),

    recordedAt: z.iso.datetime({
      offset: true,
    }).nullable(),

    changedFields: z.array(
      z.string().regex(
        /^[a-z][a-z0-9_]{0,63}$/
      )
    ).max(50),

    metadata: auditDetailsMetadataSchema,

  });

export const auditExportFormatSchema =
  z.enum(AUDIT_EXPORT_FORMATS);

export type AuditEventDetails = z.infer<
  typeof auditEventDetailsSchema
>;

export type AuditEventIdentifier = z.infer<
  typeof auditEventIdentifierSchema
>;