import { z } from "zod";

import {

  AUDIT_MODULES,

  AUDIT_OUTCOMES,

  AUDIT_SEVERITIES,

  AUDIT_LIMITS,

} from "../constants/audit.constants";

export const auditModuleSchema =
  z.enum(AUDIT_MODULES);

export const auditOutcomeSchema =
  z.enum(AUDIT_OUTCOMES);

export const auditSeveritySchema =
  z.enum(AUDIT_SEVERITIES);

const auditActorRoleSchema = z.enum([

  "SUPER_ADMIN",

  "NATIONAL_ADMIN",

  "STATE_ADMIN",

]);

const auditCountSchema = z.number()

  .int()

  .min(0)

  .max(AUDIT_LIMITS.MAX_METADATA_COUNT);

const auditCodeSchema = z.string()

  .min(1)

  .max(AUDIT_LIMITS.MAX_METADATA_CODE_LENGTH)

  .regex(
    /^[A-Z][A-Z0-9_]*$/,
    "Invalid audit metadata code."
  );

const nullableUuidSchema =
  z.uuid().nullable();

export const auditMetadataSchema = z.strictObject({

  recordCount: auditCountSchema.optional(),

  successCount: auditCountSchema.optional(),

  failureCount: auditCountSchema.optional(),

  skippedCount: auditCountSchema.optional(),

  durationMs: auditCountSchema.optional(),

  previousVersion: auditCountSchema.optional(),

  newVersion: auditCountSchema.optional(),

  previousStatus: auditCodeSchema.optional(),

  newStatus: auditCodeSchema.optional(),

  status: auditCodeSchema.optional(),

  reasonCode: auditCodeSchema.optional(),

  errorCode: auditCodeSchema.optional(),

  format: auditCodeSchema.optional(),

  source: auditCodeSchema.optional(),

  scope: auditCodeSchema.optional(),

  documentType: auditCodeSchema.optional(),

  biometricType: auditCodeSchema.optional(),

  jobId: nullableUuidSchema.optional(),

  previousStateId: nullableUuidSchema.optional(),

  newStateId: nullableUuidSchema.optional(),

  reused: z.boolean().optional(),

  bulk: z.boolean().optional(),

  previousActive: z.boolean().optional(),

  newActive: z.boolean().optional(),

}).superRefine((metadata, context) => {

  const serialized = JSON.stringify(metadata);

  const size = new TextEncoder()

    .encode(serialized)

    .length;

  if (size > AUDIT_LIMITS.MAX_METADATA_BYTES) {

    context.addIssue({

      code: "custom",

      message: "Audit metadata exceeds the allowed size.",

    });

  }

});

export const auditActionSchema = z.string()

  .min(2)

  .max(AUDIT_LIMITS.MAX_ACTION_LENGTH)

  .regex(
    /^[A-Z][A-Z0-9_]*$/,
    "Invalid audit action."
  );

export const auditResourceTypeSchema = z.string()

  .min(1)

  .max(AUDIT_LIMITS.MAX_RESOURCE_TYPE_LENGTH)

  .regex(
    /^[a-z][a-z0-9_]*$/,
    "Invalid audit resource type."
  );

export const auditChangedFieldsSchema = z.array(

  z.string()

    .min(1)

    .max(AUDIT_LIMITS.MAX_CHANGED_FIELD_LENGTH)

    .regex(
      /^[a-z][a-z0-9_]*$/,
      "Invalid changed field name."
    )

)

  .max(AUDIT_LIMITS.MAX_CHANGED_FIELDS)

  .refine(

    (fields) => new Set(fields).size === fields.length,

    "Duplicate changed fields are not allowed."

  );

export const auditEventInputSchema = z.strictObject({

  eventId: z.uuid().optional(),

  requestId: nullableUuidSchema.optional(),

  module: auditModuleSchema,

  action: auditActionSchema,

  outcome: auditOutcomeSchema.default("SUCCESS"),

  severity: auditSeveritySchema.default("INFO"),

  stateId: nullableUuidSchema.optional(),

  resourceType: auditResourceTypeSchema,

  resourceId: nullableUuidSchema.optional(),

  changedFields: auditChangedFieldsSchema.default([]),

  metadata: auditMetadataSchema.default({}),

});

export const auditLogRecordSchema = z.strictObject({

  id: z.uuid(),

  eventId: z.uuid(),

  requestId: nullableUuidSchema,

  module: auditModuleSchema,

  action: auditActionSchema,

  outcome: auditOutcomeSchema,

  severity: auditSeveritySchema,

  actorUserId: nullableUuidSchema,

  actorRole: auditActorRoleSchema.nullable(),

  actorStateId: nullableUuidSchema,

  stateId: nullableUuidSchema,

  resourceType: auditResourceTypeSchema,

  resourceId: nullableUuidSchema,

  changedFields: auditChangedFieldsSchema,

  metadata: auditMetadataSchema,

  occurredAt: z.iso.datetime({
    offset: true,
  }),

  recordedAt: z.iso.datetime({
    offset: true,
  }),

}).superRefine((record, context) => {

  if (

    record.actorUserId === null &&

    (
      record.actorRole !== null ||

      record.actorStateId !== null
    )

  ) {

    context.addIssue({

      code: "custom",

      path: ["actorUserId"],

      message: "Actor identity is inconsistent.",

    });

  }

  if (

    record.actorRole === "STATE_ADMIN" &&

    record.actorStateId === null

  ) {

    context.addIssue({

      code: "custom",

      path: ["actorStateId"],

      message: "State administrator scope is missing.",

    });

  }

  if (

    record.actorRole !== "STATE_ADMIN" &&

    record.actorStateId !== null

  ) {

    context.addIssue({

      code: "custom",

      path: ["actorStateId"],

      message: "Invalid administrator state scope.",

    });

  }

});

export type ValidatedAuditEventInput =
  z.infer<typeof auditEventInputSchema>;

export type ValidatedAuditLogRecord =
  z.infer<typeof auditLogRecordSchema>;