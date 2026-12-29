import type {

  AuditEventName,

  AuditErrorCode,

} from "../constants/audit-events.constants";


import type {

  AuditMetadata,

} from "./audit.types";


export interface RecordAuditEventRequest {

  eventId?: string;

  requestId?: string | null;

  event: AuditEventName;

  stateId?: string | null;

  resourceId?: string | null;

  changedFields?: string[];

  metadata?: AuditMetadata;

}


export interface RecordAuditEventResult {

  id: string;

  eventId: string;

  occurredAt: string;

  reused: boolean;

}


export interface RecordAuditFailureRequest {

  eventId?: string;

  requestId?: string | null;

  errorCode: AuditErrorCode;

}


export type AuditRecordingAttempt =

  | {

      recorded: true;

      result: RecordAuditEventResult;

    }

  | {

      recorded: false;

      eventId: string;

    };