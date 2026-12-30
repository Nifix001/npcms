import { z } from "zod";

const countSchema = z
  .number()
  .int()
  .nonnegative()
  .max(Number.MAX_SAFE_INTEGER);

export const dashboardComplianceFiltersSchema =
  z.object({
    editionId: z.uuid(),

    stateId: z.uuid().nullable(),
  }).strict();

export const verificationDistributionSchema =
  z.object({
    status: z
      .string()
      .regex(/^[A-Z][A-Z0-9_]{0,63}$/),

    count: countSchema.positive(),
  }).strict();

export const dashboardVerificationComplianceSchema =
  z.object({
    verified: countSchema,

    notVerified: countSchema,

    distribution: z.array(
      verificationDistributionSchema
    ).max(32),
  }).strict();

export const dashboardBiometricComplianceSchema =
  z.object({
    compliant: countSchema,

    hardwareEnrolled: countSchema,

    approvedExemptions: countSchema,

    otherCompliant: countSchema,

    outstanding: countSchema,
  }).strict();

export const dashboardDocumentComplianceSchema =
  z.object({
    passportCompliant: countSchema,

    passportOutstanding: countSchema,

    formCompliant: countSchema,

    formOutstanding: countSchema,

    fullyCompliant: countSchema,

    outstanding: countSchema,
  }).strict();

export const dashboardReadinessComplianceSchema =
  z.object({
    ready: countSchema,

    notReady: countSchema,

    readyForReview: countSchema,

    verifiedWithGaps: countSchema,

    ageEligible: countSchema,

    schoolEligible: countSchema,

    sportsCompliant: countSchema,
  }).strict();

export const dashboardComplianceSchema =
  z.object({
    editionId: z.uuid(),

    stateId: z.uuid().nullable(),

    totalParticipants: countSchema,

    verification:
      dashboardVerificationComplianceSchema,

    biometrics:
      dashboardBiometricComplianceSchema,

    documents:
      dashboardDocumentComplianceSchema,

    readiness:
      dashboardReadinessComplianceSchema,

    generatedAt: z.iso.datetime({
      offset: true,
    }),
  })
  .strict()
  .superRefine((data, context) => {
    const total =
      data.totalParticipants;

    const verification =
      data.verification;

    const biometrics =
      data.biometrics;

    const documents =
      data.documents;

    const readiness =
      data.readiness;

    function assertValid(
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

    assertValid(
      verification.verified +
        verification.notVerified === total,

      "Verification totals do not reconcile.",

      ["verification"]
    );

    const distributionTotal =
      verification.distribution.reduce(
        (sum, item) => sum + item.count,
        0
      );

    assertValid(
      distributionTotal === total,

      "Verification distribution does not reconcile.",

      ["verification", "distribution"]
    );

    const statuses =
      verification.distribution.map(
        (item) => item.status
      );

    assertValid(
      new Set(statuses).size ===
        statuses.length,

      "Duplicate verification statuses.",

      ["verification", "distribution"]
    );

    const verifiedDistribution =
      verification.distribution.find(
        (item) =>
          item.status === "VERIFIED"
      )?.count ?? 0;

    assertValid(
      verifiedDistribution ===
        verification.verified,

      "Verified participant count mismatch.",

      ["verification", "verified"]
    );

    assertValid(
      biometrics.compliant +
        biometrics.outstanding === total,

      "Biometric totals do not reconcile.",

      ["biometrics"]
    );

    assertValid(
      biometrics.hardwareEnrolled +
        biometrics.approvedExemptions +
        biometrics.otherCompliant ===
        biometrics.compliant,

      "Biometric compliance categories do not reconcile.",

      ["biometrics"]
    );

    assertValid(
      documents.passportCompliant +
        documents.passportOutstanding ===
        total,

      "Passport totals do not reconcile.",

      ["documents"]
    );

    assertValid(
      documents.formCompliant +
        documents.formOutstanding ===
        total,

      "Registration form totals do not reconcile.",

      ["documents"]
    );

    assertValid(
      documents.fullyCompliant +
        documents.outstanding === total,

      "Document totals do not reconcile.",

      ["documents"]
    );

    assertValid(
      documents.fullyCompliant <=
        Math.min(
          documents.passportCompliant,
          documents.formCompliant
        ) &&

      documents.fullyCompliant >=
        Math.max(
          0,
          documents.passportCompliant +
            documents.formCompliant -
            total
        ),

      "Invalid combined document compliance count.",

      ["documents", "fullyCompliant"]
    );

    assertValid(
      readiness.ready +
        readiness.notReady === total,

      "Readiness totals do not reconcile.",

      ["readiness"]
    );

    assertValid(
      readiness.ready <=
        Math.min(
          biometrics.compliant,

          documents.fullyCompliant,

          readiness.ageEligible,

          readiness.schoolEligible,

          readiness.sportsCompliant
        ),

      "Readiness exceeds mandatory compliance counts.",

      ["readiness", "ready"]
    );

    assertValid(
      readiness.readyForReview <=
        Math.min(
          readiness.ready,
          verification.notVerified
        ),

      "Invalid ready-for-review count.",

      ["readiness", "readyForReview"]
    );

    assertValid(
      readiness.verifiedWithGaps <=
        Math.min(
          verification.verified,
          readiness.notReady
        ),

      "Invalid verified-with-gaps count.",

      ["readiness", "verifiedWithGaps"]
    );

    assertValid(
      readiness.ready -
        readiness.readyForReview ===
        verification.verified -
          readiness.verifiedWithGaps,

      "Verification and readiness totals do not reconcile.",

      ["readiness"]
    );

    for (const field of [
      "ageEligible",
      "schoolEligible",
      "sportsCompliant",
    ] as const) {
      assertValid(
        readiness[field] <= total,

        "Compliance count exceeds participant total.",

        ["readiness", field]
      );
    }
  });