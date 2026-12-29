import {
  describe,
  expect,
  it,
} from "vitest";

import {
  IMPORT_AUDIT_EVENTS,
  PHOTO_AUDIT_EVENTS,
  EXPORT_AUDIT_EVENTS,
  DOCUMENT_AUDIT_EVENTS,
  ID_CARD_AUDIT_EVENTS,
  DATA_MANAGEMENT_AUDIT_EVENTS,
  DATA_MANAGEMENT_FAILURE_EVENTS,
  DATA_MANAGEMENT_WARNING_EVENTS,
} from "../constants/data-management-audit.constants";

import {
  isDataManagementAuditEvent,
  getDataManagementAuditCategory,
  getDataManagementAuditLabel,
  getDataManagementAuditDescription,
  isDataManagementFailureEvent,
  getDataManagementExpectedOutcome,
  getDataManagementMinimumSeverity,
  isPartialCompletionEvent,
  isDataManagementCancellationEvent,
  isDataManagementJobEvent,
} from "../utils/data-management-audit.utils";

describe("Data management audit event registry", () => {
  it("contains 24 supported events", () => {
    expect(
      DATA_MANAGEMENT_AUDIT_EVENTS
    ).toHaveLength(24);
  });

  it("contains no duplicate events", () => {
    expect(
      new Set(DATA_MANAGEMENT_AUDIT_EVENTS).size
    ).toBe(DATA_MANAGEMENT_AUDIT_EVENTS.length);
  });

  it.each(DATA_MANAGEMENT_AUDIT_EVENTS)(
    "recognizes event %s",
    (event) => {
      expect(
        isDataManagementAuditEvent(event)
      ).toBe(true);
    }
  );

  it.each([
    "",
    null,
    undefined,
    123,
    {},
    "UNKNOWN_EVENT",
    "PARTICIPANT_CREATED",
    "PASSWORD_CHANGED",
    "__proto__",
    "constructor",
  ])("rejects unsupported event %s", (event) => {
    expect(
      isDataManagementAuditEvent(event)
    ).toBe(false);
  });
});

describe("Audit event categories", () => {
  it.each(IMPORT_AUDIT_EVENTS)(
    "classifies %s as IMPORTS",
    (event) => {
      expect(
        getDataManagementAuditCategory(event)
      ).toBe("IMPORTS");
    }
  );

  it.each(PHOTO_AUDIT_EVENTS)(
    "classifies %s as PHOTOS",
    (event) => {
      expect(
        getDataManagementAuditCategory(event)
      ).toBe("PHOTOS");
    }
  );

  it.each(EXPORT_AUDIT_EVENTS)(
    "classifies %s as EXPORTS",
    (event) => {
      expect(
        getDataManagementAuditCategory(event)
      ).toBe("EXPORTS");
    }
  );

  it.each(DOCUMENT_AUDIT_EVENTS)(
    "classifies %s as DOCUMENTS",
    (event) => {
      expect(
        getDataManagementAuditCategory(event)
      ).toBe("DOCUMENTS");
    }
  );

  it.each(ID_CARD_AUDIT_EVENTS)(
    "classifies %s as ID_CARDS",
    (event) => {
      expect(
        getDataManagementAuditCategory(event)
      ).toBe("ID_CARDS");
    }
  );

  it("returns UNKNOWN for unsupported events", () => {
    expect(
      getDataManagementAuditCategory("UNKNOWN_EVENT")
    ).toBe("UNKNOWN");
  });
});

describe("Audit outcomes", () => {
  it.each(DATA_MANAGEMENT_FAILURE_EVENTS)(
    "recognizes %s as a failure event",
    (event) => {
      expect(
        isDataManagementFailureEvent(event)
      ).toBe(true);

      expect(
        getDataManagementExpectedOutcome(event)
      ).toBe("FAILURE");
    }
  );

  it.each([
    "IMPORT_JOB_COMPLETED",
    "PHOTO_UPLOAD_JOB_COMPLETED",
    "EXPORT_JOB_COMPLETED",
    "DOCUMENT_UPLOADED",
    "ID_CARD_GENERATED",
  ])("recognizes %s as successful", (event) => {
    expect(
      getDataManagementExpectedOutcome(event)
    ).toBe("SUCCESS");

    expect(
      isDataManagementFailureEvent(event)
    ).toBe(false);
  });

  it("returns null for unsupported events", () => {
    expect(
      getDataManagementExpectedOutcome("UNKNOWN_EVENT")
    ).toBeNull();
  });
});

describe("Audit severity", () => {
  it.each(DATA_MANAGEMENT_WARNING_EVENTS)(
    "requires WARNING severity for %s",
    (event) => {
      expect(
        getDataManagementMinimumSeverity(event)
      ).toBe("WARNING");
    }
  );

  it.each([
    "IMPORT_JOB_CREATED",
    "EXPORT_JOB_COMPLETED",
    "DOCUMENT_UPLOADED",
    "ID_CARD_GENERATED",
    "ID_CARD_PRINT_REQUESTED",
  ])("requires INFO severity for %s", (event) => {
    expect(
      getDataManagementMinimumSeverity(event)
    ).toBe("INFO");
  });

  it("returns null for unknown severity", () => {
    expect(
      getDataManagementMinimumSeverity("UNKNOWN_EVENT")
    ).toBeNull();
  });
});

describe("Partial completion events", () => {
  it.each([
    "IMPORT_JOB_PARTIALLY_COMPLETED",
    "PHOTO_UPLOAD_JOB_PARTIALLY_COMPLETED",
  ])("recognizes partial completion %s", (event) => {
    expect(
      isPartialCompletionEvent(event)
    ).toBe(true);

    expect(
      getDataManagementExpectedOutcome(event)
    ).toBe("SUCCESS");

    expect(
      getDataManagementMinimumSeverity(event)
    ).toBe("WARNING");
  });

  it("does not classify full completion as partial", () => {
    expect(
      isPartialCompletionEvent("IMPORT_JOB_COMPLETED")
    ).toBe(false);
  });
});

describe("Cancellation events", () => {
  it.each([
    "IMPORT_JOB_CANCELLED",
    "PHOTO_UPLOAD_JOB_CANCELLED",
    "EXPORT_JOB_CANCELLED",
  ])("recognizes cancellation %s", (event) => {
    expect(
      isDataManagementCancellationEvent(event)
    ).toBe(true);
  });

  it("does not classify failure as cancellation", () => {
    expect(
      isDataManagementCancellationEvent(
        "EXPORT_JOB_FAILED"
      )
    ).toBe(false);
  });
});

describe("Job event classification", () => {
  it.each([
    "IMPORT_JOB_CREATED",
    "IMPORT_JOB_COMPLETED",
    "PHOTO_UPLOAD_JOB_FAILED",
    "EXPORT_JOB_COMPLETED",
  ])("recognizes job event %s", (event) => {
    expect(
      isDataManagementJobEvent(event)
    ).toBe(true);
  });

  it.each([
    "DOCUMENT_UPLOADED",
    "PASSPORT_PHOTO_UPLOADED",
    "EXPORT_DOWNLOAD_AUTHORIZED",
    "ID_CARD_GENERATED",
    "UNKNOWN_EVENT",
  ])("does not classify %s as a job event", (event) => {
    expect(
      isDataManagementJobEvent(event)
    ).toBe(false);
  });
});

describe("Audit labels and descriptions", () => {
  it.each(DATA_MANAGEMENT_AUDIT_EVENTS)(
    "provides a label for %s",
    (event) => {
      expect(
        getDataManagementAuditLabel(event).length
      ).toBeGreaterThan(5);
    }
  );

  it.each(DATA_MANAGEMENT_AUDIT_EVENTS)(
    "provides a description for %s",
    (event) => {
      expect(
        getDataManagementAuditDescription(event).length
      ).toBeGreaterThan(10);
    }
  );

  it("distinguishes download authorization from download completion", () => {
    expect(
      getDataManagementAuditDescription(
        "EXPORT_DOWNLOAD_AUTHORIZED"
      )
    ).toContain("authorized");
  });

  it("does not claim a physical ID card was printed", () => {
    expect(
      getDataManagementAuditDescription(
        "ID_CARD_PRINT_REQUESTED"
      )
    ).toContain("requested");
  });

  it("returns a safe fallback label", () => {
    expect(
      getDataManagementAuditLabel("UNKNOWN_EVENT")
    ).toBe("Data management activity");
  });

  it("does not echo arbitrary event descriptions", () => {
    expect(
      getDataManagementAuditDescription(
        "UNTRUSTED_CONTENT"
      )
    ).not.toContain("UNTRUSTED_CONTENT");
  });
});