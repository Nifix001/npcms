import {
  describe,
  expect,
  it,
} from "vitest";

import {
  ADMINISTRATOR_AUDIT_EVENTS,
  AUTHENTICATION_AUDIT_EVENTS,
  ADMINISTRATOR_SECURITY_AUDIT_EVENTS,
  ADMINISTRATOR_WARNING_EVENTS,
  ADMINISTRATOR_AUDIT_SOURCES,
} from "../constants/administrator-audit.constants";

import {
  isAdministratorAuditEvent,
  isAuthenticationAuditEvent,
  isAdministratorSecurityAuditEvent,
  isAdministratorAuditSource,
  getAdministratorAuditCategory,
  getAdministratorAuditLabel,
  getAdministratorAuditDescription,
  getAdministratorAuditSeverity,
  isAdministratorAssignmentEvent,
  isAdministratorAccountStatusEvent,
  isAdministratorInvitationEvent,
  getAdministratorAuditSourceLabel,
  getAdministratorAuditRecordKey,
} from "../utils/administrator-audit.utils";

describe("Administrator audit event definitions", () => {
  it("contains eight administrator activity events", () => {
    expect(
      ADMINISTRATOR_AUDIT_EVENTS
    ).toHaveLength(8);
  });

  it("contains six authentication event labels", () => {
    expect(
      AUTHENTICATION_AUDIT_EVENTS
    ).toHaveLength(6);
  });

  it("contains no duplicate security event names", () => {
    expect(
      new Set(
        ADMINISTRATOR_SECURITY_AUDIT_EVENTS
      ).size
    ).toBe(
      ADMINISTRATOR_SECURITY_AUDIT_EVENTS.length
    );
  });

  it.each(ADMINISTRATOR_AUDIT_EVENTS)(
    "recognizes administrator event %s",
    (event) => {
      expect(
        isAdministratorAuditEvent(event)
      ).toBe(true);
    }
  );

  it.each(AUTHENTICATION_AUDIT_EVENTS)(
    "recognizes authentication event %s",
    (event) => {
      expect(
        isAuthenticationAuditEvent(event)
      ).toBe(true);
    }
  );

  it.each([
    null,
    undefined,
    "",
    123,
    {},
    "UNKNOWN_EVENT",
    "PARTICIPANT_CREATED",
    "__proto__",
    "constructor",
  ])("rejects unsupported event %s", (event) => {
    expect(
      isAdministratorSecurityAuditEvent(event)
    ).toBe(false);
  });
});

describe("Administrator audit categories", () => {
  it.each([
    "ADMIN_INVITATION_CREATED",
    "ADMIN_INVITATION_STATUS_CHANGED",
    "ADMIN_ACCOUNT_CREATED",
    "ADMIN_ROLE_CHANGED",
    "ADMIN_STATE_REASSIGNED",
    "ADMIN_ACCOUNT_ACTIVATED",
    "ADMIN_ACCOUNT_DEACTIVATED",
  ])("classifies %s as administrator activity", (event) => {
    expect(
      getAdministratorAuditCategory(event)
    ).toBe("ADMINISTRATORS");
  });

  it("classifies profile changes separately", () => {
    expect(
      getAdministratorAuditCategory(
        "ADMIN_PROFILE_UPDATED"
      )
    ).toBe("PROFILE");
  });

  it.each(AUTHENTICATION_AUDIT_EVENTS)(
    "classifies %s as authentication",
    (event) => {
      expect(
        getAdministratorAuditCategory(event)
      ).toBe("AUTHENTICATION");
    }
  );

  it("returns UNKNOWN for unsupported events", () => {
    expect(
      getAdministratorAuditCategory(
        "UNKNOWN_EVENT"
      )
    ).toBe("UNKNOWN");
  });
});

describe("Administrator audit severity", () => {
  it.each(ADMINISTRATOR_WARNING_EVENTS)(
    "assigns WARNING severity to %s",
    (event) => {
      expect(
        getAdministratorAuditSeverity(event)
      ).toBe("WARNING");
    }
  );

  it.each([
    "ADMIN_INVITATION_CREATED",
    "ADMIN_ACCOUNT_CREATED",
    "ADMIN_PROFILE_UPDATED",
    "AUTH_LOGIN",
    "AUTH_LOGOUT",
  ])("assigns INFO severity to %s", (event) => {
    expect(
      getAdministratorAuditSeverity(event)
    ).toBe("INFO");
  });

  it("returns null for unknown events", () => {
    expect(
      getAdministratorAuditSeverity("UNKNOWN")
    ).toBeNull();
  });
});

describe("Administrator activity classification", () => {
  it.each([
    "ADMIN_ROLE_CHANGED",
    "ADMIN_STATE_REASSIGNED",
  ])("recognizes assignment event %s", (event) => {
    expect(
      isAdministratorAssignmentEvent(event)
    ).toBe(true);
  });

  it.each([
    "ADMIN_ACCOUNT_ACTIVATED",
    "ADMIN_ACCOUNT_DEACTIVATED",
  ])("recognizes account status event %s", (event) => {
    expect(
      isAdministratorAccountStatusEvent(event)
    ).toBe(true);
  });

  it.each([
    "ADMIN_INVITATION_CREATED",
    "ADMIN_INVITATION_STATUS_CHANGED",
  ])("recognizes invitation event %s", (event) => {
    expect(
      isAdministratorInvitationEvent(event)
    ).toBe(true);
  });

  it("does not classify profile updates as assignments", () => {
    expect(
      isAdministratorAssignmentEvent(
        "ADMIN_PROFILE_UPDATED"
      )
    ).toBe(false);
  });
});

describe("Administrator audit sources", () => {
  it.each(ADMINISTRATOR_AUDIT_SOURCES)(
    "recognizes source %s",
    (source) => {
      expect(
        isAdministratorAuditSource(source)
      ).toBe(true);

      expect(
        getAdministratorAuditSourceLabel(source)
      ).not.toBe("Unknown audit source");
    }
  );

  it("rejects unsupported sources", () => {
    expect(
      isAdministratorAuditSource("UNTRUSTED")
    ).toBe(false);
  });

  it("creates distinct keys across audit sources", () => {
    const id = "example-id";

    const centralized =
      getAdministratorAuditRecordKey(
        "CENTRALIZED",
        id
      );

    const historical =
      getAdministratorAuditRecordKey(
        "ADMINISTRATOR_ACTIVITY",
        id
      );

    expect(centralized).not.toBe(historical);
  });
});

describe("Administrator audit presentation", () => {
  it.each(ADMINISTRATOR_SECURITY_AUDIT_EVENTS)(
    "provides a readable label for %s",
    (event) => {
      expect(
        getAdministratorAuditLabel(event).length
      ).toBeGreaterThan(5);
    }
  );

  it.each(ADMINISTRATOR_SECURITY_AUDIT_EVENTS)(
    "provides a description for %s",
    (event) => {
      expect(
        getAdministratorAuditDescription(event).length
      ).toBeGreaterThan(10);
    }
  );

  it("does not misrepresent generic account modification as a password change", () => {
    expect(
      getAdministratorAuditDescription(
        "AUTH_USER_MODIFIED"
      )
    ).not.toContain("password");
  });

  it("does not claim account recovery was completed", () => {
    expect(
      getAdministratorAuditDescription(
        "AUTH_RECOVERY_REQUESTED"
      )
    ).toContain("request");
  });

  it("provides safe fallback descriptions", () => {
    expect(
      getAdministratorAuditDescription(
        "UNTRUSTED_CONTENT"
      )
    ).not.toContain("UNTRUSTED_CONTENT");
  });
});