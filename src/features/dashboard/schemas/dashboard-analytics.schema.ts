import { z } from "zod";

const countSchema = z
  .number()
  .int()
  .nonnegative()
  .max(Number.MAX_SAFE_INTEGER);

export const dashboardAnalyticsFiltersSchema = z
  .object({
    editionId: z.uuid().nullable(),

    stateId: z.uuid().nullable(),
  })
  .strict();

export const dashboardAnalyticsEditionSchema = z
  .object({
    id: z.uuid(),

    name: z.string().min(1),

    year: z.number().int().positive(),

    status: z.enum([
      "DRAFT",
      "REGISTRATION_OPEN",
      "REGISTRATION_CLOSED",
      "COMPLETED",
      "ARCHIVED",
    ]),
  })
  .strict();

export const dashboardAnalyticsScopeSchema = z
  .object({
    type: z.enum([
      "NATIONAL",
      "STATE",
    ]),

    stateId: z.uuid().nullable(),

    stateName: z.string().nullable(),
  })
  .strict()
  .superRefine((scope, context) => {
    if (
      scope.type === "NATIONAL" &&
      (
        scope.stateId !== null ||
        scope.stateName !== null
      )
    ) {
      context.addIssue({
        code: "custom",

        message:
          "Invalid national dashboard scope.",
      });
    }

    if (
      scope.type === "STATE" &&
      (
        scope.stateId === null ||
        scope.stateName === null
      )
    ) {
      context.addIssue({
        code: "custom",

        message:
          "Invalid state dashboard scope.",
      });
    }
  });

export const dashboardAnalyticsSchema = z
  .object({
    edition:
      dashboardAnalyticsEditionSchema,

    scope:
      dashboardAnalyticsScopeSchema,

    participants: z
      .object({
        total: countSchema,

        verified: countSchema,

        pending: countSchema,

        correctionRequired: countSchema,

        rejected: countSchema,

        awaitingVerification: countSchema,

        verificationReady: countSchema,
      })
      .strict(),

    schools: z
      .object({
        totalActive: countSchema,

        participating: countSchema,
      })
      .strict(),

    states: z
      .object({
        totalActive: countSchema,

        participating: countSchema,
      })
      .strict(),

    biometrics: z
      .object({
        enrolled: countSchema,

        partial: countSchema,

        exempted: countSchema,

        notEnrolled: countSchema,

        hardwareCompliant: countSchema,

        exemptionCompliant: countSchema,

        compliant: countSchema,

        nonCompliant: countSchema,
      })
      .strict(),

    documents: z
      .object({
        passportCompliant: countSchema,

        passportMissing: countSchema,

        formCompliant: countSchema,

        formMissing: countSchema,

        fullyCompliant: countSchema,

        incomplete: countSchema,
      })
      .strict(),

    idCards: z
      .object({
        active: countSchema,

        participantsWithCards: countSchema,

        verifiedWithoutCards: countSchema,
      })
      .strict(),

    generatedAt: z.iso.datetime({
      offset: true,
    }),
  })
  .strict()
  .superRefine((data, context) => {
    const {
      participants,
      biometrics,
      documents,
      idCards,
    } = data;

    const total = participants.total;

    function assertCount(
      valid: boolean,
      message: string,
      path: string[]
    ) {
      if (!valid) {
        context.addIssue({
          code: "custom",

          message,

          path,
        });
      }
    }

    assertCount(
      participants.verified +
        participants.pending +
        participants.correctionRequired +
        participants.rejected === total,

      "Participant status totals do not reconcile.",

      ["participants"]
    );

    assertCount(
      participants.awaitingVerification ===
        participants.pending +
          participants.correctionRequired,

      "Awaiting verification total is inconsistent.",

      ["participants", "awaitingVerification"]
    );

    assertCount(
      participants.verificationReady <= total,

      "Verification readiness exceeds participant total.",

      ["participants", "verificationReady"]
    );

    assertCount(
      biometrics.enrolled +
        biometrics.partial +
        biometrics.exempted +
        biometrics.notEnrolled === total,

      "Biometric status totals do not reconcile.",

      ["biometrics"]
    );

    assertCount(
      biometrics.hardwareCompliant +
        biometrics.exemptionCompliant ===
        biometrics.compliant,

      "Biometric compliance totals are inconsistent.",

      ["biometrics", "compliant"]
    );

    assertCount(
      biometrics.compliant +
        biometrics.nonCompliant === total,

      "Biometric compliance does not reconcile.",

      ["biometrics"]
    );

    assertCount(
      documents.passportCompliant +
        documents.passportMissing === total,

      "Passport totals do not reconcile.",

      ["documents"]
    );

    assertCount(
      documents.formCompliant +
        documents.formMissing === total,

      "Registration form totals do not reconcile.",

      ["documents"]
    );

    assertCount(
      documents.fullyCompliant +
        documents.incomplete === total,

      "Document compliance totals do not reconcile.",

      ["documents"]
    );

    assertCount(
      documents.fullyCompliant <=
        documents.passportCompliant &&
        documents.fullyCompliant <=
          documents.formCompliant,

      "Full document compliance exceeds individual evidence totals.",

      ["documents", "fullyCompliant"]
    );

    assertCount(
      idCards.participantsWithCards +
        idCards.verifiedWithoutCards ===
        participants.verified,

      "ID card coverage totals do not reconcile.",

      ["idCards"]
    );

    assertCount(
      idCards.participantsWithCards <=
        idCards.active,

      "ID card participant count exceeds active card count.",

      ["idCards"]
    );

    assertCount(
      data.schools.participating <= total,

      "Participating school count exceeds participant total.",

      ["schools", "participating"]
    );

    assertCount(
      data.states.participating <= total,

      "Participating state count exceeds participant total.",

      ["states", "participating"]
    );

    assertCount(
      data.scope.type !== "STATE" ||
        (
          data.states.participating <= 1 &&
          data.states.totalActive <= 1
        ),

      "State dashboard contains multiple states.",

      ["states"]
    );
  });