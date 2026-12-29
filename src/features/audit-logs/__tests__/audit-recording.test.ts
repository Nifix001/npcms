import {

  describe,

  expect,

  it,

} from "vitest";


import {

  AUDIT_EVENTS,

  AUDIT_EVENT_NAMES,

} from "../constants/audit-events.constants";


import {

  recordAuditEventRequestSchema,

  recordAuditEventResultSchema,

  recordAuditFailureRequestSchema,

} from "../schemas/audit-recording.schema";


import {

  buildAuditEvent,

  createAuditEventId,

  createAuditRequestId,

} from "../utils/audit-event.utils";


const IDS = {

  EVENT:
    "10000000-0000-4000-8000-000000000001",

  REQUEST:
    "10000000-0000-4000-8000-000000000002",

  STATE:
    "10000000-0000-4000-8000-000000000003",

  RESOURCE:
    "10000000-0000-4000-8000-000000000004",

  RECORD:
    "10000000-0000-4000-8000-000000000005",

} as const;


const validRequest = {

  eventId: IDS.EVENT,

  requestId: IDS.REQUEST,

  event: "PARTICIPANT_UPDATED",

  stateId: IDS.STATE,

  resourceId: IDS.RESOURCE,

  changedFields: [

    "school_id",

    "full_name",

  ],

  metadata: {

    previousVersion: 1,

    newVersion: 2,

  },

};


describe("Audit event registry", () => {

  it("contains unique event names", () => {

    expect(

      new Set(AUDIT_EVENT_NAMES).size

    ).toBe(

      AUDIT_EVENT_NAMES.length

    );

  });


  it("registers participant creation", () => {

    expect(

      AUDIT_EVENTS.PARTICIPANT_CREATED.module

    ).toBe("PARTICIPANTS");

  });


  it("registers verification events correctly", () => {

    expect(

      AUDIT_EVENTS.PARTICIPANT_VERIFIED.module

    ).toBe("VERIFICATION");

  });


  it("classifies failed imports as failures", () => {

    expect(

      AUDIT_EVENTS.IMPORT_JOB_FAILED.outcome

    ).toBe("FAILURE");

  });


  it("classifies denied operations correctly", () => {

    expect(

      AUDIT_EVENTS.ACCESS_DENIED.outcome

    ).toBe("DENIED");

    expect(

      AUDIT_EVENTS.ACCESS_DENIED.severity

    ).toBe("WARNING");

  });


  it("restricts participant events to authenticated actors", () => {

    expect(

      AUDIT_EVENTS.PARTICIPANT_CREATED.allowSystemActor

    ).toBe(false);

  });


  it("allows registered maintenance events to use system actors", () => {

    expect(

      AUDIT_EVENTS.SYSTEM_MAINTENANCE_COMPLETED
        .allowSystemActor

    ).toBe(true);

  });

});


describe("Audit event request validation", () => {

  it("accepts valid participant events", () => {

    expect(

      recordAuditEventRequestSchema

        .safeParse(validRequest)

        .success

    ).toBe(true);

  });


  it("rejects unknown event names", () => {

    expect(

      recordAuditEventRequestSchema.safeParse({

        ...validRequest,

        event: "UNKNOWN_EVENT",

      }).success

    ).toBe(false);

  });


  it("requires state scope for participant events", () => {

    expect(

      recordAuditEventRequestSchema.safeParse({

        ...validRequest,

        stateId: null,

      }).success

    ).toBe(false);

  });


  it("requires participant resource identifiers", () => {

    expect(

      recordAuditEventRequestSchema.safeParse({

        ...validRequest,

        resourceId: null,

      }).success

    ).toBe(false);

  });


  it("allows national export events without state scope", () => {

    expect(

      recordAuditEventRequestSchema.safeParse({

        event: "EXPORT_JOB_COMPLETED",

        resourceId: IDS.RESOURCE,

        stateId: null,

      }).success

    ).toBe(true);

  });


  it("allows maintenance events without resource identifiers", () => {

    expect(

      recordAuditEventRequestSchema.safeParse({

        event: "SYSTEM_MAINTENANCE_COMPLETED",

      }).success

    ).toBe(true);

  });


  it.each([

    "actorUserId",

    "actorRole",

    "actorStateId",

    "module",

    "action",

    "outcome",

    "severity",

    "resourceType",

    "occurredAt",

  ])("rejects caller-supplied %s", (key) => {

    expect(

      recordAuditEventRequestSchema.safeParse({

        ...validRequest,

        [key]: "UNAUTHORIZED_VALUE",

      }).success

    ).toBe(false);

  });


  it("rejects sensitive metadata", () => {

    expect(

      recordAuditEventRequestSchema.safeParse({

        ...validRequest,

        metadata: {

          password: "example",

        },

      }).success

    ).toBe(false);

  });

});


describe("Audit event builder", () => {

  it("derives the correct module", () => {

    const result = buildAuditEvent(validRequest);

    expect(result.module).toBe("PARTICIPANTS");

  });


  it("derives the correct resource type", () => {

    const result = buildAuditEvent(validRequest);

    expect(result.resourceType).toBe("participant");

  });


  it("derives the correct outcome", () => {

    const result = buildAuditEvent(validRequest);

    expect(result.outcome).toBe("SUCCESS");

  });


  it("preserves supplied event identifiers", () => {

    const result = buildAuditEvent(validRequest);

    expect(result.eventId).toBe(IDS.EVENT);

  });


  it("preserves request correlation identifiers", () => {

    const result = buildAuditEvent(validRequest);

    expect(result.requestId).toBe(IDS.REQUEST);

  });


  it("sorts changed fields consistently", () => {

    const result = buildAuditEvent(validRequest);

    expect(result.changedFields).toEqual([

      "full_name",

      "school_id",

    ]);

  });


  it("does not mutate the original field array", () => {

    const fields = [

      "school_id",

      "full_name",

    ];

    buildAuditEvent({

      ...validRequest,

      changedFields: fields,

    });

    expect(fields).toEqual([

      "school_id",

      "full_name",

    ]);

  });


  it("generates missing event identifiers", () => {

    const result = buildAuditEvent({

      ...validRequest,

      eventId: undefined,

    });

    expect(result.eventId).toBeDefined();

  });


  it("generates distinct identifiers", () => {

    expect(

      createAuditEventId()

    ).not.toBe(

      createAuditEventId()

    );

    expect(

      createAuditRequestId()

    ).not.toBe(

      createAuditRequestId()

    );

  });


  it("assigns warning severity to participant archival", () => {

    const result = buildAuditEvent({

      ...validRequest,

      event: "PARTICIPANT_ARCHIVED",

    });

    expect(result.severity).toBe("WARNING");

  });


  it("assigns failure outcome to failed operations", () => {

    const result = buildAuditEvent({

      event: "OPERATION_FAILED",

      metadata: {

        errorCode: "DATABASE_ERROR",

      },

    });

    expect(result.outcome).toBe("FAILURE");

  });

});


describe("Audit failure request security", () => {

  it("accepts registered error codes", () => {

    expect(

      recordAuditFailureRequestSchema.safeParse({

        requestId: IDS.REQUEST,

        errorCode: "DATABASE_ERROR",

      }).success

    ).toBe(true);

  });


  it("rejects arbitrary error messages", () => {

    expect(

      recordAuditFailureRequestSchema.safeParse({

        errorCode: "Unexpected database error",

      }).success

    ).toBe(false);

  });


  it("rejects raw error details", () => {

    expect(

      recordAuditFailureRequestSchema.safeParse({

        errorCode: "DATABASE_ERROR",

        stack: "Example stack trace",

      }).success

    ).toBe(false);

  });


  it("rejects arbitrary actor identifiers", () => {

    expect(

      recordAuditFailureRequestSchema.safeParse({

        errorCode: "FORBIDDEN",

        actorUserId: IDS.RESOURCE,

      }).success

    ).toBe(false);

  });


  it("rejects unauthorized state identifiers", () => {

    expect(

      recordAuditFailureRequestSchema.safeParse({

        errorCode: "FORBIDDEN",

        stateId: IDS.STATE,

      }).success

    ).toBe(false);

  });

});


describe("Audit recording response validation", () => {

  const validResponse = {

    id: IDS.RECORD,

    eventId: IDS.EVENT,

    occurredAt: "2026-12-29T12:00:00.000Z",

    reused: false,

  };


  it("accepts a successful recording response", () => {

    expect(

      recordAuditEventResultSchema

        .safeParse(validResponse)

        .success

    ).toBe(true);

  });


  it("accepts an idempotently reused record", () => {

    expect(

      recordAuditEventResultSchema.safeParse({

        ...validResponse,

        reused: true,

      }).success

    ).toBe(true);

  });


  it("rejects malformed response identifiers", () => {

    expect(

      recordAuditEventResultSchema.safeParse({

        ...validResponse,

        id: "invalid",

      }).success

    ).toBe(false);

  });


  it("rejects malformed timestamps", () => {

    expect(

      recordAuditEventResultSchema.safeParse({

        ...validResponse,

        occurredAt: "invalid-date",

      }).success

    ).toBe(false);

  });

});