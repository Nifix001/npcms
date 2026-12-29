import "server-only";


import {

  createPrivilegedClient,

} from "@/lib/supabase/privileged";


import {

  authorizeAction,

} from "@/features/authorization/services/authorization.service";


import {

  PERMISSIONS,

} from "@/features/authorization/constants/permissions";


import {

  handleDatabaseError,

  BulkManagementError,

} from "@/features/bulk-management/utils/bulk-management-error";


import {

  AUDIT_EVENTS,

} from "../constants/audit-events.constants";


import {

  AUDIT_MESSAGES,

} from "../constants/audit.constants";


import {

  recordAuditEventResultSchema,

  recordAuditFailureRequestSchema,

} from "../schemas/audit-recording.schema";


import {

  buildAuditEvent,

  createAuditEventId,

} from "../utils/audit-event.utils";


import type {

  RecordAuditEventResult,

  RecordAuditEventRequest,

  AuditRecordingAttempt,

} from "../types/audit-recording.types";


type BuiltAuditEvent = ReturnType<

  typeof buildAuditEvent

>;


type AdministratorPermission =

  Parameters<typeof authorizeAction>[0];


// =====================================================
// 1. Internal trusted RPC execution
// =====================================================

async function executeAuditRecording(

  actorUserId: string | null,

  event: BuiltAuditEvent

): Promise<RecordAuditEventResult> {

  const eventId = event.eventId;

  if (!eventId) {

    throw new BulkManagementError(

      AUDIT_MESSAGES.INVALID_EVENT,

      "VALIDATION_ERROR"

    );

  }


  const supabase = createPrivilegedClient();


  const { data, error } = await supabase.rpc(

    "record_backend_audit_event",

    {

      p_actor_user_id: actorUserId!,

      p_event_id: eventId,

      p_module: event.module,

      p_action: event.action,

      p_outcome: event.outcome,

      p_severity: event.severity,

      p_resource_type: event.resourceType,

      p_request_id:

        event.requestId ?? undefined,

      p_state_id:

        event.stateId ?? undefined,

      p_resource_id:

        event.resourceId ?? undefined,

      p_changed_fields:

        event.changedFields,

      p_metadata:

        event.metadata,

    }

  );


  if (error) {

    handleDatabaseError(error);

  }


  const parsed =

    recordAuditEventResultSchema.safeParse(data);


  if (

    !parsed.success ||

    parsed.data.eventId !== eventId

  ) {

    throw new BulkManagementError(

      AUDIT_MESSAGES.RECORDING_FAILED,

      "INTERNAL_ERROR"

    );

  }


  return parsed.data;

}


// =====================================================
// 2. Record an authenticated administrator event
// =====================================================

/**
 * Internal server-side function.
 *
 * Call only after the relevant business operation has
 * been authorized and its resource scope verified.
 *
 * Never expose this function as a generic server action.
 */

export async function recordAdministratorAuditEvent(

  permission: AdministratorPermission,

  input: RecordAuditEventRequest

): Promise<RecordAuditEventResult> {

  const admin = await authorizeAction(permission);


  const event = buildAuditEvent(input);


  const definition =

    AUDIT_EVENTS[input.event];


  if (definition.allowSystemActor) {

    throw new BulkManagementError(

      AUDIT_MESSAGES.INVALID_EVENT,

      "VALIDATION_ERROR"

    );

  }


  if (admin.role === "STATE_ADMIN") {

    if (

      !admin.stateUuid ||

      event.stateId !== admin.stateUuid

    ) {

      throw new BulkManagementError(

        AUDIT_MESSAGES.ACCESS_DENIED,

        "FORBIDDEN"

      );

    }

  }


  return executeAuditRecording(

    admin.id,

    event

  );

}


// =====================================================
// 3. Record an internal system maintenance event
// =====================================================

/**
 * Internal scheduled-job or maintenance use only.
 *
 * Must not be called from an unauthenticated public route.
 */

export async function recordSystemAuditEvent(

  input: RecordAuditEventRequest

): Promise<RecordAuditEventResult> {

  const event = buildAuditEvent(input);


  const definition =

    AUDIT_EVENTS[input.event];


  if (!definition.allowSystemActor) {

    throw new BulkManagementError(

      AUDIT_MESSAGES.ACCESS_DENIED,

      "FORBIDDEN"

    );

  }


  return executeAuditRecording(

    null,

    event

  );

}


// =====================================================
// 4. Record a failed authenticated operation
// =====================================================

export async function recordAuditFailure(

  input: unknown

): Promise<RecordAuditEventResult> {

  const admin = await authorizeAction(

    PERMISSIONS.PROFILE_VIEW

  );


  const request =

    recordAuditFailureRequestSchema.parse(input);


  const event = buildAuditEvent({

    eventId: request.eventId,

    requestId: request.requestId,

    event: "OPERATION_FAILED",

    stateId:

      admin.role === "STATE_ADMIN"

        ? admin.stateUuid

        : null,

    metadata: {

      errorCode: request.errorCode,

    },

  });


  return executeAuditRecording(

    admin.id,

    event

  );

}


// =====================================================
// 5. Record a denied authenticated operation
// =====================================================

export async function recordAuditAccessDenied(

  input: unknown

): Promise<RecordAuditEventResult> {

  const admin = await authorizeAction(

    PERMISSIONS.PROFILE_VIEW

  );


  const request =

    recordAuditFailureRequestSchema.parse(input);


  const event = buildAuditEvent({

    eventId: request.eventId,

    requestId: request.requestId,

    event: "ACCESS_DENIED",

    stateId:

      admin.role === "STATE_ADMIN"

        ? admin.stateUuid

        : null,

    metadata: {

      errorCode: "FORBIDDEN",

    },

  });


  return executeAuditRecording(

    admin.id,

    event

  );

}


// =====================================================
// 6. Best-effort failure recording
// =====================================================

/**
 * Use only for secondary failure reporting.
 *
 * Do not use for mandatory transactional auditing.
 */

export async function tryRecordAuditFailure(

  input: unknown

): Promise<AuditRecordingAttempt> {

  const eventId = createAuditEventId();


  try {

    const request =

      recordAuditFailureRequestSchema.parse(input);


    const result = await recordAuditFailure({

      ...request,

      eventId:

        request.eventId ?? eventId,

    });


    return {

      recorded: true,

      result,

    };

  } catch {

    // Never log the raw input, error object,
    // credentials or participant information.

    console.error(

      "[NPCMS_AUDIT] Failure event recording unsuccessful.",

      {
        eventId,
      }

    );


    return {

      recorded: false,

      eventId,

    };

  }

}