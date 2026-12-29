import {

  PARTICIPANT_AUDITABLE_FIELDS,

  SCHOOL_AUDITABLE_FIELDS,

  RESOURCE_AUDIT_FIELD_LABELS,

  RESOURCE_ARCHIVE_FIELDS,

  RESOURCE_AUDIT_EVENTS,

  type ResourceAuditType,

} from "../constants/resource-audit.constants";


type ResourceAuditEvent =

  (typeof RESOURCE_AUDIT_EVENTS)[ResourceAuditType][

    keyof (typeof RESOURCE_AUDIT_EVENTS)[ResourceAuditType]

  ];


const ALL_RESOURCE_AUDIT_FIELDS = new Set<string>([

  ...PARTICIPANT_AUDITABLE_FIELDS,

  ...SCHOOL_AUDITABLE_FIELDS,

  ...RESOURCE_ARCHIVE_FIELDS,

]);


const RESOURCE_AUDIT_EVENT_NAMES = new Set<string>([

  ...Object.values(
    RESOURCE_AUDIT_EVENTS.participant
  ),

  ...Object.values(
    RESOURCE_AUDIT_EVENTS.school
  ),

]);


export function isResourceAuditEvent(

  value: unknown

): value is ResourceAuditEvent {

  return (

    typeof value === "string" &&

    RESOURCE_AUDIT_EVENT_NAMES.has(value)

  );

}


export function isResourceAuditableField(

  value: unknown

): value is string {

  return (

    typeof value === "string" &&

    ALL_RESOURCE_AUDIT_FIELDS.has(value)

  );

}


export function getResourceAuditableFields(

  resourceType: ResourceAuditType

): readonly string[] {

  return resourceType === "participant"

    ? PARTICIPANT_AUDITABLE_FIELDS

    : SCHOOL_AUDITABLE_FIELDS;

}


export function getResourceAuditFieldLabel(

  field: string

): string {

  if (!isResourceAuditableField(field)) {

    return "Other field";

  }


  return (

    RESOURCE_AUDIT_FIELD_LABELS[field] ??

    "Other field"

  );

}


export function getResourceAuditFieldLabels(

  fields: readonly string[]

): string[] {

  const uniqueFields = [...new Set(fields)];


  return uniqueFields

    .filter(isResourceAuditableField)

    .map(getResourceAuditFieldLabel);

}


export function getResourceAuditEventLabel(

  action: string

): string {

  switch (action) {

    case "PARTICIPANT_CREATED":

      return "Participant registered";


    case "PARTICIPANT_UPDATED":

      return "Participant updated";


    case "PARTICIPANT_ARCHIVED":

      return "Participant archived";


    case "SCHOOL_CREATED":

      return "School registered";


    case "SCHOOL_UPDATED":

      return "School updated";


    case "SCHOOL_ARCHIVED":

      return "School archived";


    default:

      return "Resource activity";

  }

}


export function getResourceAuditDescription(

  action: string,

  changedFields: readonly string[] = []

): string {

  const label = getResourceAuditEventLabel(action);


  if (

    action !== "PARTICIPANT_UPDATED" &&

    action !== "SCHOOL_UPDATED"

  ) {

    return `${label}.`;

  }


  const labels = getResourceAuditFieldLabels(

    changedFields

  );


  if (labels.length === 0) {

    return `${label}.`;

  }


  return `${label}. Changed fields: ${labels.join(", ")}.`;

}