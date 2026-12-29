import {

  describe,

  expect,

  it,

} from "vitest";

import {

  auditEventInputSchema,

  auditMetadataSchema,

  auditChangedFieldsSchema,

  auditLogRecordSchema,

} from "../schemas/audit.schema";

import {

  AUDIT_MODULES,

  AUDIT_MODULE_LABELS,

} from "../constants/audit.constants";

const IDS = {

  EVENT:
    "10000000-0000-4000-8000-000000000001",

  REQUEST:
    "10000000-0000-4000-8000-000000000002",

  ACTOR:
    "10000000-0000-4000-8000-000000000003",

  STATE:
    "10000000-0000-4000-8000-000000000004",

  RESOURCE:
    "10000000-0000-4000-8000-000000000005",

  RECORD:
    "10000000-0000-4000-8000-000000000006",

} as const;

const validEvent = {

  eventId: IDS.EVENT,

  requestId: IDS.REQUEST,

  module: "PARTICIPANTS",

  action: "PARTICIPANT_UPDATED",

  stateId: IDS.STATE,

  resourceType: "participant",

  resourceId: IDS.RESOURCE,

  changedFields: ["full_name"],

  metadata: {

    previousVersion: 1,

    newVersion: 2,

  },

};

const validRecord = {

  id: IDS.RECORD,

  eventId: IDS.EVENT,

  requestId: IDS.REQUEST,

  module: "PARTICIPANTS",

  action: "PARTICIPANT_UPDATED",

  outcome: "SUCCESS",

  severity: "INFO",

  actorUserId: IDS.ACTOR,

  actorRole: "STATE_ADMIN",

  actorStateId: IDS.STATE,

  stateId: IDS.STATE,

  resourceType: "participant",

  resourceId: IDS.RESOURCE,

  changedFields: ["full_name"],

  metadata: {

    previousVersion: 1,

    newVersion: 2,

  },

  occurredAt: "2026-12-28T12:00:00.000Z",

  recordedAt: "2026-12-28T12:00:00.000Z",

};

describe("Audit event foundation", () => {

  it("accepts a valid audit event", () => {

    expect(

      auditEventInputSchema.safeParse(validEvent).success

    ).toBe(true);

  });

  it("provides default outcome and severity", () => {

    const result = auditEventInputSchema.parse(validEvent);

    expect(result.outcome).toBe("SUCCESS");

    expect(result.severity).toBe("INFO");

  });

  it("rejects unsupported modules", () => {

    expect(

      auditEventInputSchema.safeParse({

        ...validEvent,

        module: "UNKNOWN_MODULE",

      }).success

    ).toBe(false);

  });

  it("rejects malformed actions", () => {

    expect(

      auditEventInputSchema.safeParse({

        ...validEvent,

        action: "participant updated",

      }).success

    ).toBe(false);

  });

  it("rejects unsupported outcomes", () => {

    expect(

      auditEventInputSchema.safeParse({

        ...validEvent,

        outcome: "UNKNOWN",

      }).success

    ).toBe(false);

  });

  it("rejects unsupported severity values", () => {

    expect(

      auditEventInputSchema.safeParse({

        ...validEvent,

        severity: "UNKNOWN",

      }).success

    ).toBe(false);

  });

  it("rejects invalid resource identifiers", () => {

    expect(

      auditEventInputSchema.safeParse({

        ...validEvent,

        resourceId: "invalid-uuid",

      }).success

    ).toBe(false);

  });

  it("rejects malformed resource types", () => {

    expect(

      auditEventInputSchema.safeParse({

        ...validEvent,

        resourceType: "Participant Record",

      }).success

    ).toBe(false);

  });

});

describe("Audit actor protection", () => {

  it.each([

    ["actorUserId", IDS.ACTOR],

    ["actorRole", "SUPER_ADMIN"],

    ["actorStateId", IDS.STATE],

    ["occurredAt", "2026-12-28T12:00:00.000Z"],

  ])("rejects caller-supplied %s", (key, value) => {

    expect(

      auditEventInputSchema.safeParse({

        ...validEvent,

        [key]: value,

      }).success

    ).toBe(false);

  });

});

describe("Audit metadata security", () => {

  it("accepts approved metadata", () => {

    expect(

      auditMetadataSchema.safeParse({

        recordCount: 100,

        successCount: 95,

        failureCount: 5,

        format: "XLSX",

        bulk: true,

        jobId: IDS.RESOURCE,

      }).success

    ).toBe(true);

  });

  it.each([

    "password",

    "accessToken",

    "refreshToken",

    "fingerprintTemplate",

    "passportPhoto",

    "signedUrl",

    "documentContents",

    "email",

    "phoneNumber",

    "fullName",

    "dateOfBirth",

    "address",

    "previousValue",

    "newValue",

  ])("rejects unsupported metadata key %s", (key) => {

    expect(

      auditMetadataSchema.safeParse({

        [key]: "example-value",

      }).success

    ).toBe(false);

  });

  it("rejects nested metadata objects", () => {

    expect(

      auditMetadataSchema.safeParse({

        status: {

          value: "COMPLETED",

        },

      }).success

    ).toBe(false);

  });

  it("rejects metadata arrays", () => {

    expect(

      auditMetadataSchema.safeParse({

        status: ["COMPLETED"],

      }).success

    ).toBe(false);

  });

  it("rejects negative record counts", () => {

    expect(

      auditMetadataSchema.safeParse({

        recordCount: -1,

      }).success

    ).toBe(false);

  });

  it("rejects fractional record counts", () => {

    expect(

      auditMetadataSchema.safeParse({

        recordCount: 1.5,

      }).success

    ).toBe(false);

  });

  it("rejects excessive record counts", () => {

    expect(

      auditMetadataSchema.safeParse({

        recordCount: 1_000_000_000_000,

      }).success

    ).toBe(false);

  });

  it("rejects free-text status values", () => {

    expect(

      auditMetadataSchema.safeParse({

        status: "The participant was registered",

      }).success

    ).toBe(false);

  });

  it("rejects invalid metadata UUIDs", () => {

    expect(

      auditMetadataSchema.safeParse({

        jobId: "invalid-uuid",

      }).success

    ).toBe(false);

  });

});

describe("Audit changed field validation", () => {

  it("accepts valid field names", () => {

    expect(

      auditChangedFieldsSchema.safeParse([

        "full_name",

        "school_id",

        "date_of_birth",

      ]).success

    ).toBe(true);

  });

  it("rejects duplicate field names", () => {

    expect(

      auditChangedFieldsSchema.safeParse([

        "full_name",

        "full_name",

      ]).success

    ).toBe(false);

  });

  it("rejects field values and malformed names", () => {

    expect(

      auditChangedFieldsSchema.safeParse([

        "full_name=Example Student",

      ]).success

    ).toBe(false);

  });

  it("rejects excessive changed fields", () => {

    const fields = Array.from(

      { length: 51 },

      (_, index) => `field_${index}`

    );

    expect(

      auditChangedFieldsSchema.safeParse(fields).success

    ).toBe(false);

  });

});

describe("Audit record consistency", () => {

  it("accepts a valid state administrator event", () => {

    expect(

      auditLogRecordSchema.safeParse(validRecord).success

    ).toBe(true);

  });

  it("rejects a state administrator without a state", () => {

    expect(

      auditLogRecordSchema.safeParse({

        ...validRecord,

        actorStateId: null,

      }).success

    ).toBe(false);

  });

  it("rejects a national administrator with an actor state", () => {

    expect(

      auditLogRecordSchema.safeParse({

        ...validRecord,

        actorRole: "NATIONAL_ADMIN",

      }).success

    ).toBe(false);

  });

  it("allows national administrators to affect state resources", () => {

    expect(

      auditLogRecordSchema.safeParse({

        ...validRecord,

        actorRole: "NATIONAL_ADMIN",

        actorStateId: null,

      }).success

    ).toBe(true);

  });

  it("rejects a role without an actor identity", () => {

    expect(

      auditLogRecordSchema.safeParse({

        ...validRecord,

        actorUserId: null,

      }).success

    ).toBe(false);

  });

  it("accepts an unattributed system event", () => {

    expect(

      auditLogRecordSchema.safeParse({

        ...validRecord,

        module: "SYSTEM",

        actorUserId: null,

        actorRole: null,

        actorStateId: null,

        stateId: null,

      }).success

    ).toBe(true);

  });

});

describe("Audit module labels", () => {

  it.each(AUDIT_MODULES)(

    "provides a display label for %s",

    (module) => {

      expect(

        AUDIT_MODULE_LABELS[module].length

      ).toBeGreaterThan(0);

    }

  );

});