import {
  describe,
  expect,
  it,
} from "vitest";

import {
  administratorInvitationSchema,
  administratorInvitationReservationSchema,
  administratorInvitationResultSchema,
} from "../schemas/administrator-invitation.schema";

const REQUEST_ID =
  "11111111-1111-4111-8111-111111111111";

const STATE_ID =
  "22222222-2222-4222-8222-222222222222";

const INVITATION_ID =
  "33333333-3333-4333-8333-333333333333";

const USER_ID =
  "44444444-4444-4444-8444-444444444444";

const validInvitation = {
  requestId: REQUEST_ID,

  fullName: "Test Administrator",

  email: "administrator@example.com",

  role: "STATE_ADMIN",

  stateId: STATE_ID,
};

describe(
  "Administrator invitation validation",
  () => {
    it("accepts a valid state administrator invitation", () => {
      expect(
        administratorInvitationSchema
          .safeParse(validInvitation)
          .success
      ).toBe(true);
    });

    it("accepts a national administrator without a state", () => {
      expect(
        administratorInvitationSchema
          .safeParse({
            ...validInvitation,

            role: "NATIONAL_ADMIN",

            stateId: null,
          })
          .success
      ).toBe(true);
    });

    it("normalizes email addresses", () => {
      const result =
        administratorInvitationSchema.parse({
          ...validInvitation,

          email:
            "ADMINISTRATOR@EXAMPLE.COM",
        });

      expect(
        result.email
      ).toBe(
        "administrator@example.com"
      );
    });

    it.each([
      {
        role: "SUPER_ADMIN",

        stateId: null,
      },

      {
        role: "STATE_ADMIN",

        stateId: null,
      },

      {
        role: "NATIONAL_ADMIN",

        stateId: STATE_ID,
      },

      {
        email: "invalid-email",
      },

      {
        fullName: "",
      },

      {
        fullName: "A",
      },

      {
        fullName: "A".repeat(151),
      },

      {
        requestId: "invalid-request",
      },

      {
        stateId: "invalid-state",
      },

      {
        password: "TemporaryPassword",
      },

      {
        isActive: true,
      },

      {
        bypassAuthorization: true,
      },
    ])(
      "rejects invalid invitation %j",

      (changes) => {
        expect(
          administratorInvitationSchema
            .safeParse({
              ...validInvitation,

              ...changes,
            })
            .success
        ).toBe(false);
      }
    );
  }
);

describe(
  "Administrator invitation reservation",
  () => {
    it("accepts a new reservation", () => {
      expect(
        administratorInvitationReservationSchema
          .safeParse({
            invitationId:
              INVITATION_ID,

            status: "PENDING",

            reused: false,
          })
          .success
      ).toBe(true);
    });

    it("accepts a reused invitation", () => {
      expect(
        administratorInvitationReservationSchema
          .safeParse({
            invitationId:
              INVITATION_ID,

            status: "SENT",

            reused: true,
          })
          .success
      ).toBe(true);
    });

    it("rejects unknown invitation statuses", () => {
      expect(
        administratorInvitationReservationSchema
          .safeParse({
            invitationId:
              INVITATION_ID,

            status: "UNKNOWN",

            reused: false,
          })
          .success
      ).toBe(false);
    });
  }
);

describe(
  "Administrator invitation result",
  () => {
    it("accepts a successful invitation", () => {
      expect(
        administratorInvitationResultSchema
          .safeParse({
            invitationId:
              INVITATION_ID,

            userId:
              USER_ID,

            status: "SENT",
          })
          .success
      ).toBe(true);
    });

    it("rejects sensitive response fields", () => {
      expect(
        administratorInvitationResultSchema
          .safeParse({
            invitationId:
              INVITATION_ID,

            userId:
              USER_ID,

            status: "SENT",

            accessToken:
              "sensitive-token",
          })
          .success
      ).toBe(false);
    });
  }
);