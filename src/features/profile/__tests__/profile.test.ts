import {
  describe,
  expect,
  it,
} from "vitest";

import {
  profileFullNameSchema,
  updateAdministratorProfileSchema,
  administratorPersonalProfileSchema,
  changeAdministratorPasswordSchema,
  newAdministratorPasswordSchema,
  passwordRecoveryRequestSchema,
  passwordResetSchema,
} from "../schemas/profile.schema";


const REQUEST_ID =
  "11111111-1111-4111-8111-111111111111";

const USER_ID =
  "22222222-2222-4222-8222-222222222222";


describe(
  "Administrator profile validation",
  () => {

    it("accepts a valid full name", () => {

      expect(
        profileFullNameSchema.safeParse(
          "NPCMS Administrator"
        ).success
      ).toBe(true);

    });


    it("trims surrounding whitespace", () => {

      expect(
        profileFullNameSchema.parse(
          "  Test Administrator  "
        )
      ).toBe("Test Administrator");

    });


    it("rejects an empty name", () => {

      expect(
        profileFullNameSchema.safeParse(
          " "
        ).success
      ).toBe(false);

    });


    it("rejects names longer than 150 characters", () => {

      expect(
        profileFullNameSchema.safeParse(
          "A".repeat(151)
        ).success
      ).toBe(false);

    });


    it("rejects control characters", () => {

      expect(
        profileFullNameSchema.safeParse(
          "Test\u0000Administrator"
        ).success
      ).toBe(false);

    });

  }
);


describe(
  "Profile update request restrictions",
  () => {

    const validRequest = {

      requestId: REQUEST_ID,

      fullName: "Updated Administrator",

      expectedFullName:
        "Previous Administrator",

    };


    it("accepts a valid profile update", () => {

      expect(
        updateAdministratorProfileSchema
          .safeParse(validRequest)
          .success
      ).toBe(true);

    });


    it.each([

      {
        userId: USER_ID,
      },

      {
        role: "SUPER_ADMIN",
      },

      {
        stateId: USER_ID,
      },

      {
        isActive: true,
      },

      {
        email: "another@example.com",
      },

    ])(
      "rejects unauthorized profile fields %j",
      (changes) => {

        expect(

          updateAdministratorProfileSchema
            .safeParse({

              ...validRequest,

              ...changes,

            })
            .success

        ).toBe(false);

      }
    );

  }
);


describe(
  "Personal profile response validation",
  () => {

    const validProfile = {

      userId: USER_ID,

      fullName: "Test Administrator",

      email: "admin@example.com",

      role: "NATIONAL_ADMIN",

      stateId: null,

      stateName: null,

      isActive: true,

      emailConfirmed: true,

      createdAt:
        "2026-12-28T10:00:00+00:00",

      updatedAt:
        "2026-12-28T10:00:00+00:00",

      lastSignInAt: null,

    };


    it("accepts a valid active administrator", () => {

      expect(
        administratorPersonalProfileSchema
          .safeParse(validProfile)
          .success
      ).toBe(true);

    });


    it("rejects inactive administrator responses", () => {

      expect(
        administratorPersonalProfileSchema
          .safeParse({

            ...validProfile,

            isActive: false,

          })
          .success
      ).toBe(false);

    });

  }
);


describe(
  "Administrator password validation",
  () => {

    const validRequest = {

      currentPassword:
        "Previous-password-123",

      newPassword:
        "New-password-456",

      confirmPassword:
        "New-password-456",

    };


    it("accepts a valid password change", () => {

      expect(
        changeAdministratorPasswordSchema
          .safeParse(validRequest)
          .success
      ).toBe(true);

    });


    it("requires the current password", () => {

      expect(
        changeAdministratorPasswordSchema
          .safeParse({

            ...validRequest,

            currentPassword: "",

          })
          .success
      ).toBe(false);

    });


    it("rejects mismatched passwords", () => {

      expect(
        changeAdministratorPasswordSchema
          .safeParse({

            ...validRequest,

            confirmPassword:
              "Different-password-789",

          })
          .success
      ).toBe(false);

    });


    it("rejects password reuse", () => {

      expect(
        changeAdministratorPasswordSchema
          .safeParse({

            ...validRequest,

            newPassword:
              validRequest.currentPassword,

            confirmPassword:
              validRequest.currentPassword,

          })
          .success
      ).toBe(false);

    });


    it("rejects short passwords", () => {

      expect(
        newAdministratorPasswordSchema
          .safeParse("short")
          .success
      ).toBe(false);

    });


    it("rejects passwords exceeding the byte limit", () => {

      expect(
        newAdministratorPasswordSchema
          .safeParse("é".repeat(40))
          .success
      ).toBe(false);

    });


    it("does not trim password whitespace", () => {

      const password =
        "  My secure password  ";

      expect(
        newAdministratorPasswordSchema
          .parse(password)
      ).toBe(password);

    });

  }
);


describe(
  "Password recovery validation",
  () => {

    it("normalizes email addresses", () => {

      const result =
        passwordRecoveryRequestSchema
          .parse({

            email:
              "  ADMIN@EXAMPLE.COM  ",

          });

      expect(result.email)
        .toBe("admin@example.com");

    });


    it("rejects invalid email addresses", () => {

      expect(
        passwordRecoveryRequestSchema
          .safeParse({

            email: "invalid-email",

          })
          .success
      ).toBe(false);

    });


    it("rejects arbitrary redirect destinations", () => {

      expect(
        passwordRecoveryRequestSchema
          .safeParse({

            email: "admin@example.com",

            redirectTo:
              "https://untrusted.example",

          })
          .success
      ).toBe(false);

    });


    it("accepts matching reset passwords", () => {

      expect(
        passwordResetSchema
          .safeParse({

            password:
              "New-secure-password",

            confirmPassword:
              "New-secure-password",

          })
          .success
      ).toBe(true);

    });


    it("rejects mismatched reset passwords", () => {

      expect(
        passwordResetSchema
          .safeParse({

            password:
              "New-secure-password",

            confirmPassword:
              "Another-password",

          })
          .success
      ).toBe(false);

    });

  }
);