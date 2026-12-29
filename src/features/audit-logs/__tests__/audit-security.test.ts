import {
  describe,
  expect,
  it,
} from "vitest";

import {
  auditExportSnapshotSchema,
} from "../schemas/audit-security.schema";

import {
  AUDIT_SECURITY_LIMITS,
} from "../constants/audit-security.constants";

import {
  AUDIT_EVENTS,
  AUDIT_EVENT_NAMES,
} from "../constants/audit-events.constants";

import {
  auditDetailsMetadataSchema,
} from "../schemas/audit-details.schema";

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

  occurredAt: "2026-12-29T10:00:00Z",

  source: "CENTRALIZED",

};

describe("Audit snapshot security", () => {

  it("accepts an empty snapshot", () => {

    expect(

      auditExportSnapshotSchema.safeParse({

        exceedsLimit: false,

        recordCount: 0,

        records: [],

      }).success

    ).toBe(true);

  });

  it("accepts a valid snapshot", () => {

    expect(

      auditExportSnapshotSchema.safeParse({

        exceedsLimit: false,

        recordCount: 1,

        records: [sampleRecord],

      }).success

    ).toBe(true);

  });

  it("rejects inconsistent record counts", () => {

    expect(

      auditExportSnapshotSchema.safeParse({

        exceedsLimit: false,

        recordCount: 2,

        records: [sampleRecord],

      }).success

    ).toBe(false);

  });

  it("rejects duplicate audit records", () => {

    expect(

      auditExportSnapshotSchema.safeParse({

        exceedsLimit: false,

        recordCount: 2,

        records: [

          sampleRecord,

          sampleRecord,

        ],

      }).success

    ).toBe(false);

  });

  it("accepts identical IDs from different sources", () => {

    expect(

      auditExportSnapshotSchema.safeParse({

        exceedsLimit: false,

        recordCount: 2,

        records: [

          sampleRecord,

          {

            ...sampleRecord,

            source: "ADMINISTRATOR_ACTIVITY",

          },

        ],

      }).success

    ).toBe(true);

  });

  it("accepts an exceeded-limit response", () => {

    expect(

      auditExportSnapshotSchema.safeParse({

        exceedsLimit: true,

        recordCount: 5001,

        records: [],

      }).success

    ).toBe(true);

  });

  it("rejects records in an exceeded-limit response", () => {

    expect(

      auditExportSnapshotSchema.safeParse({

        exceedsLimit: true,

        recordCount: 5001,

        records: [sampleRecord],

      }).success

    ).toBe(false);

  });

  it("rejects unsupported snapshot sources", () => {

    expect(

      auditExportSnapshotSchema.safeParse({

        exceedsLimit: false,

        recordCount: 1,

        records: [

          {

            ...sampleRecord,

            source: "UNTRUSTED",

          },

        ],

      }).success

    ).toBe(false);

  });

  it("enforces the maximum record count", () => {

    expect(

      auditExportSnapshotSchema.safeParse({

        exceedsLimit: false,

        recordCount: 5001,

        records: [],

      }).success

    ).toBe(false);

  });

});

describe("Audit security limits", () => {

  it("limits exports to 5000 records", () => {

    expect(

      AUDIT_SECURITY_LIMITS.MAX_SNAPSHOT_RECORDS

    ).toBe(5000);

  });

  it("limits snapshot requests to five per minute", () => {

    expect(

      AUDIT_SECURITY_LIMITS.MAX_EXPORT_REQUESTS_PER_MINUTE

    ).toBe(5);

  });

  it("limits generated files to four MiB", () => {

    expect(

      AUDIT_SECURITY_LIMITS.MAX_EXPORT_FILE_BYTES

    ).toBe(4194304);

  });

});

describe("Audit registry integrity", () => {

  it("contains 59 unique registered events", () => {

    expect(AUDIT_EVENT_NAMES).toHaveLength(59);

    expect(

      new Set(AUDIT_EVENT_NAMES).size

    ).toBe(59);

  });

  it("registers password changes as warnings", () => {

    expect(

      AUDIT_EVENTS.PASSWORD_CHANGED.module

    ).toBe("AUTHENTICATION");

    expect(

      AUDIT_EVENTS.PASSWORD_CHANGED.severity

    ).toBe("WARNING");

  });

  it("requires an actor for audit exports", () => {

    expect(

      AUDIT_EVENTS.AUDIT_EXPORT_GENERATED.allowSystemActor

    ).toBe(false);

  });

  it("requires a resource ID for audit exports", () => {

    expect(

      AUDIT_EVENTS.AUDIT_EXPORT_GENERATED.requiresResource

    ).toBe(true);

  });

});

describe("Confidential audit metadata", () => {

  it.each([

    { password: "secret" },

    { passwordHash: "hash" },

    { fingerprintTemplate: "template" },

    { refreshToken: "token" },

    { passportPhoto: "photo" },

    { signedDocument: "document" },

    { participantName: "Name" },

  ])(

    "rejects confidential metadata",

    (metadata) => {

      expect(

        auditDetailsMetadataSchema.safeParse(
          metadata
        ).success

      ).toBe(false);

    }

  );

});