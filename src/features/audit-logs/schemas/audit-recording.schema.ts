import { z } from "zod";


import {

  AUDIT_EVENTS,

  AUDIT_EVENT_NAMES,

  AUDIT_ERROR_CODES,

} from "../constants/audit-events.constants";


import {

  auditMetadataSchema,

  auditChangedFieldsSchema,

} from "./audit.schema";


export const auditEventNameSchema = z.custom<

  keyof typeof AUDIT_EVENTS

>(

  (value) =>

    typeof value === "string" &&

    AUDIT_EVENT_NAMES.some(
      (event) => event === value
    ),

  {
    message: "Unsupported audit event.",
  }

);


export const recordAuditEventRequestSchema =

  z.strictObject({

    eventId: z.uuid().optional(),

    requestId: z.uuid().nullable().optional(),

    event: auditEventNameSchema,

    stateId: z.uuid().nullable().optional(),

    resourceId: z.uuid().nullable().optional(),

    changedFields:
      auditChangedFieldsSchema.default([]),

    metadata:
      auditMetadataSchema.default({}),

  }).superRefine((request, context) => {

    const definition = AUDIT_EVENTS[request.event];

    if (!definition) {

      return;

    }


    if (

      definition.requiresState &&

      !request.stateId

    ) {

      context.addIssue({

        code: "custom",

        path: ["stateId"],

        message: "The affected state is required.",

      });

    }


    if (

      definition.requiresResource &&

      !request.resourceId

    ) {

      context.addIssue({

        code: "custom",

        path: ["resourceId"],

        message: "The affected resource is required.",

      });

    }

  });


export const recordAuditEventResultSchema =

  z.strictObject({

    id: z.uuid(),

    eventId: z.uuid(),

    occurredAt: z.iso.datetime({
      offset: true,
    }),

    reused: z.boolean(),

  });


export const recordAuditFailureRequestSchema =

  z.strictObject({

    eventId: z.uuid().optional(),

    requestId: z.uuid().nullable().optional(),

    errorCode: z.enum(AUDIT_ERROR_CODES),

  });


export type ValidatedAuditRecordingRequest =

  z.infer<typeof recordAuditEventRequestSchema>;


export type ValidatedAuditRecordingResult =

  z.infer<typeof recordAuditEventResultSchema>;