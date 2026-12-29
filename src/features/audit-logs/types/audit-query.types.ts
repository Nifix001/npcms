import type { z } from "zod";

import type {
  auditQuerySchema,
  auditListRecordSchema,
  auditQueryResponseSchema,
  auditQuerySummarySchema,
  auditPaginationSchema,
  auditStateOptionSchema,
} from "../schemas/audit-query.schema";

export type AuditQuery = z.infer<
  typeof auditQuerySchema
>;

export type AuditListRecord = z.infer<
  typeof auditListRecordSchema
>;

export type AuditQueryResponse = z.infer<
  typeof auditQueryResponseSchema
>;

export type AuditQuerySummary = z.infer<
  typeof auditQuerySummarySchema
>;

export type AuditPagination = z.infer<
  typeof auditPaginationSchema
>;

export type AuditStateOption = z.infer<
  typeof auditStateOptionSchema
>;

export type AuditSearchParams = Record<
  string,
  string | string[] | undefined
>;