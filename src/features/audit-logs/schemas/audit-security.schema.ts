import { z } from "zod";

import {
  auditListRecordSchema,
} from "./audit-query.schema";

import {
  AUDIT_SECURITY_LIMITS,
} from "../constants/audit-security.constants";

const successfulSnapshotSchema = z.object({

  exceedsLimit: z.literal(false),

  recordCount: z.number()
    .int()
    .nonnegative()
    .max(
      AUDIT_SECURITY_LIMITS.MAX_SNAPSHOT_RECORDS
    ),

  records: z.array(
    auditListRecordSchema
  ).max(
    AUDIT_SECURITY_LIMITS.MAX_SNAPSHOT_RECORDS
  ),

});

const exceededSnapshotSchema = z.object({

  exceedsLimit: z.literal(true),

  recordCount: z.literal(
    AUDIT_SECURITY_LIMITS.MAX_SNAPSHOT_RECORDS + 1
  ),

  records: z.array(
    auditListRecordSchema
  ).length(0),

});

export const auditExportSnapshotSchema =

  z.discriminatedUnion(

    "exceedsLimit",

    [
      successfulSnapshotSchema,
      exceededSnapshotSchema,
    ]

  ).superRefine((value, context) => {

    if (value.exceedsLimit) {
      return;
    }

    if (
      value.recordCount !== value.records.length
    ) {

      context.addIssue({

        code: "custom",

        path: ["recordCount"],

        message:
          "Audit snapshot record count mismatch.",

      });

    }

    const keys = new Set<string>();

    for (const record of value.records) {

      const key =
        `${record.source}:${record.id}`;

      if (keys.has(key)) {

        context.addIssue({

          code: "custom",

          path: ["records"],

          message:
            "Duplicate audit snapshot record.",

        });

        break;

      }

      keys.add(key);

    }

  });

export type AuditExportSnapshot = z.infer<
  typeof auditExportSnapshotSchema
>;