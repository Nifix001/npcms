import {

  describe,

  expect,

  it,

} from "vitest";


import {

  PARTICIPANT_AUDITABLE_FIELDS,

  SCHOOL_AUDITABLE_FIELDS,

  RESOURCE_ARCHIVE_FIELDS,

  RESOURCE_AUDIT_EVENTS,

} from "../constants/resource-audit.constants";


import {

  isResourceAuditEvent,

  isResourceAuditableField,

  getResourceAuditableFields,

  getResourceAuditFieldLabel,

  getResourceAuditFieldLabels,

  getResourceAuditEventLabel,

  getResourceAuditDescription,

} from "../utils/resource-audit.utils";


describe("Participant auditable fields", () => {

  it("contains unique field names", () => {

    expect(

      new Set(PARTICIPANT_AUDITABLE_FIELDS).size

    ).toBe(

      PARTICIPANT_AUDITABLE_FIELDS.length

    );

  });


  it("includes participant identity fields", () => {

    expect(

      PARTICIPANT_AUDITABLE_FIELDS

    ).toContain("first_name");

    expect(

      PARTICIPANT_AUDITABLE_FIELDS

    ).toContain("surname");

  });


  it("includes school assignment", () => {

    expect(

      PARTICIPANT_AUDITABLE_FIELDS

    ).toContain("school_id");

  });


  it.each([

    "biometric_status",

    "verification_status",

    "verification_remarks",

    "verified_at",

    "verified_by",

    "updated_at",

    "updated_by",

    "search_text",

    "state_id",

    "registration_id",

  ])("excludes unrelated field %s", (field) => {

    expect(

      PARTICIPANT_AUDITABLE_FIELDS

    ).not.toContain(field);

  });

});


describe("School auditable fields", () => {

  it("contains unique field names", () => {

    expect(

      new Set(SCHOOL_AUDITABLE_FIELDS).size

    ).toBe(

      SCHOOL_AUDITABLE_FIELDS.length

    );

  });


  it("includes school business information", () => {

    expect(

      SCHOOL_AUDITABLE_FIELDS

    ).toContain("name");

    expect(

      SCHOOL_AUDITABLE_FIELDS

    ).toContain("school_type");

    expect(

      SCHOOL_AUDITABLE_FIELDS

    ).toContain("principal_name");

  });


  it.each([

    "state_id",

    "school_code",

    "updated_at",

    "updated_by",

    "created_at",

    "created_by",

  ])("excludes system field %s", (field) => {

    expect(

      SCHOOL_AUDITABLE_FIELDS

    ).not.toContain(field);

  });

});


describe("Resource audit event recognition", () => {

  it.each([

    RESOURCE_AUDIT_EVENTS.participant.created,

    RESOURCE_AUDIT_EVENTS.participant.updated,

    RESOURCE_AUDIT_EVENTS.participant.archived,

    RESOURCE_AUDIT_EVENTS.school.created,

    RESOURCE_AUDIT_EVENTS.school.updated,

    RESOURCE_AUDIT_EVENTS.school.archived,

  ])("recognizes registered event %s", (event) => {

    expect(

      isResourceAuditEvent(event)

    ).toBe(true);

  });


  it.each([

    "UNKNOWN_EVENT",

    "PARTICIPANT_VERIFIED",

    "PASSWORD_CHANGED",

    "IMPORT_JOB_COMPLETED",

    "",

    null,

    undefined,

    123,

  ])("rejects unrelated event %s", (event) => {

    expect(

      isResourceAuditEvent(event)

    ).toBe(false);

  });

});


describe("Resource audit field recognition", () => {

  it("recognizes participant fields", () => {

    expect(

      isResourceAuditableField("first_name")

    ).toBe(true);

  });


  it("recognizes school fields", () => {

    expect(

      isResourceAuditableField("principal_name")

    ).toBe(true);

  });


  it("recognizes archive fields", () => {

    for (const field of RESOURCE_ARCHIVE_FIELDS) {

      expect(

        isResourceAuditableField(field)

      ).toBe(true);

    }

  });


  it.each([

    "password",

    "fingerprint_template",

    "access_token",

    "refresh_token",

    "service_role_key",

    "verification_remarks",

    "unknown_field",

    "constructor",

    "__proto__",

    null,

    undefined,

  ])("rejects unsupported field %s", (field) => {

    expect(

      isResourceAuditableField(field)

    ).toBe(false);

  });

});


describe("Resource field labels", () => {

  it("returns readable participant field labels", () => {

    expect(

      getResourceAuditFieldLabel("first_name")

    ).toBe("First name");

  });


  it("returns readable school field labels", () => {

    expect(

      getResourceAuditFieldLabel("principal_name")

    ).toBe("Principal name");

  });


  it("does not display arbitrary field names", () => {

    expect(

      getResourceAuditFieldLabel("access_token")

    ).toBe("Other field");

  });


  it("removes duplicate field names", () => {

    expect(

      getResourceAuditFieldLabels([

        "first_name",

        "first_name",

        "surname",

      ])

    ).toEqual([

      "First name",

      "Surname",

    ]);

  });


  it("filters unsupported fields", () => {

    expect(

      getResourceAuditFieldLabels([

        "phone",

        "password",

        "school_id",

      ])

    ).toEqual([

      "Phone number",

      "School",

    ]);

  });


  it("returns participant field definitions", () => {

    expect(

      getResourceAuditableFields("participant")

    ).toEqual(

      PARTICIPANT_AUDITABLE_FIELDS

    );

  });


  it("returns school field definitions", () => {

    expect(

      getResourceAuditableFields("school")

    ).toEqual(

      SCHOOL_AUDITABLE_FIELDS

    );

  });

});


describe("Resource audit descriptions", () => {

  it("describes participant registration", () => {

    expect(

      getResourceAuditDescription(

        "PARTICIPANT_CREATED"

      )

    ).toBe("Participant registered.");

  });


  it("describes participant changes", () => {

    expect(

      getResourceAuditDescription(

        "PARTICIPANT_UPDATED",

        ["first_name", "school_id"]

      )

    ).toBe(

      "Participant updated. Changed fields: First name, School."

    );

  });


  it("describes participant archival", () => {

    expect(

      getResourceAuditDescription(

        "PARTICIPANT_ARCHIVED",

        ["deleted_at", "deleted_by"]

      )

    ).toBe("Participant archived.");

  });


  it("describes school registration", () => {

    expect(

      getResourceAuditEventLabel(

        "SCHOOL_CREATED"

      )

    ).toBe("School registered");

  });


  it("describes school updates", () => {

    expect(

      getResourceAuditDescription(

        "SCHOOL_UPDATED",

        ["name", "principal_name"]

      )

    ).toBe(

      "School updated. Changed fields: School name, Principal name."

    );

  });


  it("describes school archival", () => {

    expect(

      getResourceAuditDescription(

        "SCHOOL_ARCHIVED"

      )

    ).toBe("School archived.");

  });


  it("handles empty changed fields", () => {

    expect(

      getResourceAuditDescription(

        "PARTICIPANT_UPDATED",

        []

      )

    ).toBe("Participant updated.");

  });


  it("does not expose unsupported field names", () => {

    expect(

      getResourceAuditDescription(

        "SCHOOL_UPDATED",

        ["password", "name"]

      )

    ).toBe(

      "School updated. Changed fields: School name."

    );

  });


  it("handles unsupported events safely", () => {

    expect(

      getResourceAuditDescription(

        "UNKNOWN_EVENT"

      )

    ).toBe("Resource activity.");

  });

});