import { randomUUID } from "node:crypto";


import {

  AUDIT_EVENTS,

} from "../constants/audit-events.constants";


import {

  auditEventInputSchema,

} from "../schemas/audit.schema";


import {

  recordAuditEventRequestSchema,

} from "../schemas/audit-recording.schema";


export function createAuditEventId(): string {

  return randomUUID();

}


export function createAuditRequestId(): string {

  return randomUUID();

}


export function buildAuditEvent(input: unknown) {

  const request =

    recordAuditEventRequestSchema.parse(input);


  const definition =

    AUDIT_EVENTS[request.event];


  return auditEventInputSchema.parse({

    eventId:

      request.eventId ??

      createAuditEventId(),

    requestId:

      request.requestId ?? null,

    module:

      definition.module,

    action:

      request.event,

    outcome:

      definition.outcome,

    severity:

      definition.severity,

    stateId:

      request.stateId ?? null,

    resourceType:

      definition.resourceType,

    resourceId:

      request.resourceId ?? null,

    changedFields:

      [...request.changedFields].sort(),

    metadata:

      request.metadata,

  });

}