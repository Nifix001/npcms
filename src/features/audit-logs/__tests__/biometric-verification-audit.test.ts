import {

  describe,

  expect,

  it,

} from "vitest";


import {

  BIOMETRIC_AUDIT_EVENTS,

  VERIFICATION_AUDIT_EVENTS,

  BIOMETRIC_VERIFICATION_AUDIT_EVENTS,

  STATE_VERIFIER_ONLY_AUDIT_EVENTS,

} from "../constants/biometric-verification-audit.constants";


import {

  isBiometricAuditEvent,

  isVerificationAuditEvent,

  isBiometricVerificationAuditEvent,

  requiresStateVerifier,

  getBiometricVerificationAuditLabel,

  getBiometricVerificationAuditDescription,

  getBiometricVerificationAuditCategory,

} from "../utils/biometric-verification-audit.utils";


describe("Biometric audit events", () => {

  it.each(BIOMETRIC_AUDIT_EVENTS)(

    "recognizes biometric event %s",

    (event) => {

      expect(

        isBiometricAuditEvent(event)

      ).toBe(true);

    }

  );


  it.each(VERIFICATION_AUDIT_EVENTS)(

    "does not classify verification event %s as biometric",

    (event) => {

      expect(

        isBiometricAuditEvent(event)

      ).toBe(false);

    }

  );

});


describe("Verification audit events", () => {

  it.each(VERIFICATION_AUDIT_EVENTS)(

    "recognizes verification event %s",

    (event) => {

      expect(

        isVerificationAuditEvent(event)

      ).toBe(true);

    }

  );


  it.each(BIOMETRIC_AUDIT_EVENTS)(

    "does not classify biometric event %s as verification",

    (event) => {

      expect(

        isVerificationAuditEvent(event)

      ).toBe(false);

    }

  );

});


describe("Combined audit event registry", () => {

  it("contains nine unique events", () => {

    expect(

      BIOMETRIC_VERIFICATION_AUDIT_EVENTS.length

    ).toBe(9);


    expect(

      new Set(

        BIOMETRIC_VERIFICATION_AUDIT_EVENTS

      ).size

    ).toBe(9);

  });


  it.each(BIOMETRIC_VERIFICATION_AUDIT_EVENTS)(

    "recognizes supported event %s",

    (event) => {

      expect(

        isBiometricVerificationAuditEvent(event)

      ).toBe(true);

    }

  );


  it.each([

    "UNKNOWN_EVENT",

    "PARTICIPANT_CREATED",

    "SCHOOL_UPDATED",

    "PASSWORD_CHANGED",

    "",

    null,

    undefined,

    123,

    "__proto__",

    "constructor",

  ])("rejects unsupported event %s", (event) => {

    expect(

      isBiometricVerificationAuditEvent(event)

    ).toBe(false);

  });

});


describe("State verifier requirements", () => {

  it.each(STATE_VERIFIER_ONLY_AUDIT_EVENTS)(

    "requires assigned state verifier for %s",

    (event) => {

      expect(

        requiresStateVerifier(event)

      ).toBe(true);

    }

  );


  it.each([

    "BIOMETRIC_ENROLLED",

    "BIOMETRIC_REENROLLED",

    "BIOMETRIC_EXEMPTION_REQUESTED",

    "PARTICIPANT_VERIFICATION_INVALIDATED",

  ])("does not classify %s as an explicit review", (event) => {

    expect(

      requiresStateVerifier(event)

    ).toBe(false);

  });


  it("does not recognize unknown review events", () => {

    expect(

      requiresStateVerifier("UNKNOWN_EVENT")

    ).toBe(false);

  });

});


describe("Audit event labels", () => {

  it("returns biometric enrolment label", () => {

    expect(

      getBiometricVerificationAuditLabel(

        "BIOMETRIC_ENROLLED"

      )

    ).toBe("Biometric enrolment completed");

  });


  it("returns exemption approval label", () => {

    expect(

      getBiometricVerificationAuditLabel(

        "BIOMETRIC_EXEMPTION_APPROVED"

      )

    ).toBe("Biometric exemption approved");

  });


  it("returns participant verification label", () => {

    expect(

      getBiometricVerificationAuditLabel(

        "PARTICIPANT_VERIFIED"

      )

    ).toBe("Participant verified");

  });


  it("returns verification invalidation label", () => {

    expect(

      getBiometricVerificationAuditLabel(

        "PARTICIPANT_VERIFICATION_INVALIDATED"

      )

    ).toBe("Participant verification invalidated");

  });


  it("returns safe fallback for unknown events", () => {

    expect(

      getBiometricVerificationAuditLabel(

        "UNKNOWN_EVENT"

      )

    ).toBe("Biometric or verification activity");

  });

});


describe("Audit event descriptions", () => {

  it.each(BIOMETRIC_VERIFICATION_AUDIT_EVENTS)(

    "provides a description for %s",

    (event) => {

      expect(

        getBiometricVerificationAuditDescription(event).length

      ).toBeGreaterThan(10);

    }

  );


  it("describes the two-thumb enrolment requirement", () => {

    expect(

      getBiometricVerificationAuditDescription(

        "BIOMETRIC_ENROLLED"

      )

    ).toContain("Both required thumbprint captures");

  });


  it("describes the assigned state administrator restriction", () => {

    expect(

      getBiometricVerificationAuditDescription(

        "PARTICIPANT_VERIFIED"

      )

    ).toContain("assigned state administrator");

  });


  it("does not echo arbitrary event strings", () => {

    const value = "UNTRUSTED_EVENT_CONTENT";


    expect(

      getBiometricVerificationAuditDescription(value)

    ).not.toContain(value);

  });

});


describe("Audit event categories", () => {

  it.each(BIOMETRIC_AUDIT_EVENTS)(

    "classifies %s as biometric",

    (event) => {

      expect(

        getBiometricVerificationAuditCategory(event)

      ).toBe("BIOMETRIC");

    }

  );


  it.each(VERIFICATION_AUDIT_EVENTS)(

    "classifies %s as verification",

    (event) => {

      expect(

        getBiometricVerificationAuditCategory(event)

      ).toBe("VERIFICATION");

    }

  );


  it("handles unknown categories safely", () => {

    expect(

      getBiometricVerificationAuditCategory(

        "UNKNOWN_EVENT"

      )

    ).toBe("UNKNOWN");

  });

});