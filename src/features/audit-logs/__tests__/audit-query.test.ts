import {
  describe,
  expect,
  it,
} from "vitest";

import {
  auditQuerySchema,
  auditListRecordSchema,
  auditQueryResponseSchema,
} from "../schemas/audit-query.schema";

import {
  buildAuditQueryUrl,
  formatAuditAction,
  getAuditStartBoundary,
  getAuditEndBoundary,
  getAuditRecordKey,
} from "../utils/audit-presentation.utils";

const id =
  "550e8400-e29b-41d4-a716-446655440000";

const sampleRecord = {

  id,

  eventId: id,

  module: "PARTICIPANTS",

  action: "PARTICIPANT_CREATED",

  outcome: "SUCCESS",

  severity: "INFO",

  actorUserId: id,

  actorRole: "STATE_ADMIN",

  stateId: id,

  stateName: "Ondo",

  resourceType: "participant",

  resourceId: id,

  occurredAt: "2026-12-29T10:00:00+00:00",

  source: "CENTRALIZED",

};

describe("Audit query validation", () => {

  it("uses default pagination", () => {

    const result = auditQuerySchema.parse({});

    expect(result.page).toBe(1);

    expect(result.pageSize).toBe(20);

  });

  it("accepts valid filters", () => {

    const result = auditQuerySchema.parse({

      module: "VERIFICATION",

      outcome: "SUCCESS",

      severity: "INFO",

      page: "2",

      pageSize: "50",

    });

    expect(result.page).toBe(2);

    expect(result.pageSize).toBe(50);

  });

  it("normalizes empty filters", () => {

    const result = auditQuerySchema.parse({

      search: "",

      module: "",

      stateId: "",

      from: "",

    });

    expect(result.search).toBeUndefined();

    expect(result.module).toBeUndefined();

    expect(result.stateId).toBeUndefined();

    expect(result.from).toBeUndefined();

  });

  it("rejects an unsupported module", () => {

    expect(
      auditQuerySchema.safeParse({
        module: "INVALID_MODULE",
      }).success
    ).toBe(false);

  });

  it("rejects an unsupported outcome", () => {

    expect(
      auditQuerySchema.safeParse({
        outcome: "UNKNOWN",
      }).success
    ).toBe(false);

  });

  it("rejects invalid state identifiers", () => {

    expect(
      auditQuerySchema.safeParse({
        stateId: "ondo",
      }).success
    ).toBe(false);

  });

  it("rejects invalid administrator identifiers", () => {

    expect(
      auditQuerySchema.safeParse({
        actorId: "administrator",
      }).success
    ).toBe(false);

  });

  it.each([0, -1, 1.5, 10001])(
    "rejects invalid page %s",
    (page) => {

      expect(
        auditQuerySchema.safeParse({
          page,
        }).success
      ).toBe(false);

    }
  );

  it("rejects excessive page sizes", () => {

    expect(
      auditQuerySchema.safeParse({
        pageSize: 101,
      }).success
    ).toBe(false);

  });

  it("rejects excessive search length", () => {

    expect(
      auditQuerySchema.safeParse({
        search: "a".repeat(101),
      }).success
    ).toBe(false);

  });

  it("rejects a reversed date range", () => {

    expect(
      auditQuerySchema.safeParse({

        from: "2026-12-30",

        to: "2026-12-29",

      }).success
    ).toBe(false);

  });

  it("accepts a single-day date range", () => {

    expect(
      auditQuerySchema.safeParse({

        from: "2026-12-29",

        to: "2026-12-29",

      }).success
    ).toBe(true);

  });

});

describe("Audit listing records", () => {

  it("accepts centralized audit records", () => {

    expect(
      auditListRecordSchema.safeParse(
        sampleRecord
      ).success
    ).toBe(true);

  });

  it("accepts authentication records with missing historical fields", () => {

    expect(
      auditListRecordSchema.safeParse({

        ...sampleRecord,

        module: "AUTHENTICATION",

        action: "AUTH_LOGIN",

        outcome: null,

        actorRole: null,

        stateId: null,

        stateName: null,

        resourceId: null,

        resourceType: "authentication_event",

        source: "SUPABASE_AUTH",

      }).success
    ).toBe(true);

  });

  it("rejects invalid timestamps", () => {

    expect(
      auditListRecordSchema.safeParse({

        ...sampleRecord,

        occurredAt: "invalid-date",

      }).success
    ).toBe(false);

  });

  it("rejects unsupported audit sources", () => {

    expect(
      auditListRecordSchema.safeParse({

        ...sampleRecord,

        source: "UNTRUSTED",

      }).success
    ).toBe(false);

  });

});

describe("Audit response validation", () => {

  it("accepts an empty result", () => {

    expect(
      auditQueryResponseSchema.safeParse({

        records: [],

        states: [],

        summary: {

          total: 0,

          successful: 0,

          failed: 0,

          denied: 0,

          unspecified: 0,

          critical: 0,

        },

        pagination: {

          page: 1,

          pageSize: 20,

          total: 0,

          totalPages: 1,

        },

      }).success
    ).toBe(true);

  });

});

describe("Audit date boundaries", () => {

  it("converts Nigerian midnight to UTC", () => {

    expect(
      getAuditStartBoundary("2026-12-29")
    ).toBe("2026-12-28T23:00:00.000Z");

  });

  it("includes the entire selected end date", () => {

    expect(
      getAuditEndBoundary("2026-12-29")
    ).toBe("2026-12-29T23:00:00.000Z");

  });

  it("handles the end of the year", () => {

    expect(
      getAuditEndBoundary("2026-12-31")
    ).toBe("2026-12-31T23:00:00.000Z");

  });

});

describe("Audit presentation utilities", () => {

  it("preserves filters when changing pages", () => {

    const query = auditQuerySchema.parse({

      module: "IMPORTS",

      outcome: "SUCCESS",

      page: 1,

    });

    const url = buildAuditQueryUrl(query, {
      page: 2,
    });

    expect(url).toContain("module=IMPORTS");

    expect(url).toContain("outcome=SUCCESS");

    expect(url).toContain("page=2");

  });

  it("formats ordinary event names", () => {

    expect(
      formatAuditAction("PARTICIPANT_CREATED")
    ).toBe("Participant created");

  });

  it("uses specialized administrator event labels", () => {

    expect(
      formatAuditAction("ADMIN_ROLE_CHANGED")
    ).toBe("Administrator role changed");

  });

  it("distinguishes identical IDs from different sources", () => {

    const record =
      auditListRecordSchema.parse(sampleRecord);

    expect(
      getAuditRecordKey(record)
    ).not.toBe(

      getAuditRecordKey({

        ...record,

        source: "ADMINISTRATOR_ACTIVITY",

      })

    );

  });

});