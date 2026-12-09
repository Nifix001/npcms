"use client";

import { useState } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  Fingerprint,
  ShieldCheck,
  AlertCircle,
  History,
  UserRound,
  ExternalLink,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
  ParticipantStatus,
} from "@/features/participants/components/participant-status";

import {
  BIOMETRIC_STATUS_LABELS,
} from "@/features/biometrics/types/biometric.types";

import {
  DEFAULT_VERIFICATION_CHECKLIST,
  VERIFICATION_CHECKLIST_ITEMS,
  type VerificationDecision,
} from "../types/verification.types";

import {
  ParticipantPhoto,
} from "@/features/photos/components/participant-photo";

import {
  useParticipantPhoto,
} from "@/features/photos/hooks/use-participant-photo";
import {
  DocumentPreview,
} from "@/features/documents/components/document-preview";

import {
  useParticipantDocument,
} from "@/features/documents/hooks/use-participant-document";

import {
  usePermissions,
} from "@/features/authorization/hooks/use-permissions";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  useVerificationReview,
} from "../hooks/use-verification-review";

export function VerificationReview({
  id,
}: {
  id: string;
}) {
  const {
    can,
    canReviewParticipantVerificationStateUuid,
  } = usePermissions();

  const {
    data: reviewData,
    isLoading: reviewLoading,
    error: reviewLoadError,
    reviewMutation,
  } = useVerificationReview(id);

  const participant = reviewData?.participant;

  const {
    document: signedDocument,
    loading: signedDocumentLoading,
  } = useParticipantDocument(
    participant?.signedForm ?? "",
    participant?.id ?? "",
    "SIGNED_REGISTRATION_FORM"
  );

  const signedFormAvailable =
    !!signedDocument;

  const {
    url: passportUrl,
    loading: passportLoading,
  } = useParticipantPhoto(
    participant?.passportPhoto ?? "",
    participant?.id ?? ""
  );

  const passportAvailable = !!passportUrl;

  const [checklist, setChecklist] = useState(
    DEFAULT_VERIFICATION_CHECKLIST
  );

  const [remarks, setRemarks] = useState("");

  const [decision, setDecision] =
    useState<VerificationDecision | null>(null);

  if (reviewLoading) {
    return (
      <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
        Loading participant verification record...
      </div>
    );
  }

  if (!participant || !reviewData) {
    return (
      <div className="space-y-4 rounded-xl border bg-card p-10 text-center">
        <h2 className="text-xl font-semibold">
          Participant unavailable
        </h2>

        <p className="text-sm text-muted-foreground">
          {reviewLoadError instanceof Error
            ? reviewLoadError.message
            : "The participant could not be loaded for this edition or is outside your access scope."}
        </p>

        <Link
          href="/verification"
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Back to Verification
        </Link>
      </div>
    );
  }

  const canReview =
    canReviewParticipantVerificationStateUuid(
      participant.stateUuid
    ) &&
    can(PERMISSIONS.PARTICIPANTS_VERIFY);

  const editable =
    canReview &&
    participant.verificationStatus !== "VERIFIED";

  const enrollment = reviewData.enrollment;
  const biometricStatus = participant.biometricStatus;

  const biometricReady =
    biometricStatus === "ENROLLED" ||
    biometricStatus === "EXEMPTED";

  const history = reviewData.history;

  const participantName = [
    participant.surname,
    participant.firstName,
    participant.otherNames,
  ].filter(Boolean).join(" ");

  const completed = Object.values(checklist)
    .filter(Boolean).length;

  const checklistComplete =
    VERIFICATION_CHECKLIST_ITEMS.every(
      ({ key }) => checklist[key]
    );


  async function submitDecision() {
    if (!decision) return;

    if (
      decision === "VERIFIED" &&
      !checklistComplete
    ) {
      toast.error("Complete the verification checklist first.");
      return;
    }

    if (
      decision === "VERIFIED" &&
      (!passportAvailable || passportLoading)
    ) {
      toast.error(
        "Upload a valid passport photograph before verification."
      );
      return;
    }

    if (
      decision === "VERIFIED" &&
      (!signedFormAvailable || signedDocumentLoading)
    ) {
      toast.error(
        "Upload a valid signed registration form before verification."
      );
      return;
    }

    if (decision === "VERIFIED" && !biometricReady) {
      toast.error(
        "Complete biometric enrolment or obtain an approved exemption first."
      );
      return;
    }

    if (
      decision !== "VERIFIED" &&
      !remarks.trim()
    ) {
      toast.error("Remarks are required for this decision.");
      return;
    }

    try {
      await reviewMutation.mutateAsync({
        participantId: id,
        decision,
        reviewRemarks: remarks,
      });

      toast.success("Verification decision recorded.");

      setDecision(null);
      setRemarks("");
      setChecklist(DEFAULT_VERIFICATION_CHECKLIST);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save decision."
      );
    }
  }

  return (
    <div className="space-y-6">
      <Link
        href="/verification"
        className="inline-flex h-9 items-center justify-center rounded-md px-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
      >
        <ArrowLeft className="mr-2 size-4" />
        Back to Verification
      </Link>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Participant Review
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Review participant eligibility and registration evidence.
        </p>
      </div>
      <Card className="shadow-none">
        <CardContent className="space-y-4 p-5">
          <h3 className="font-semibold">
            Passport Photograph
          </h3>

          <ParticipantPhoto
            reference={participant.passportPhoto}
            participantId={participant.id}
            name={participantName}
            className="mx-auto aspect-3/4 w-full max-w-44"
          />

          <p className="text-sm text-muted-foreground">
            {passportLoading
              ? "Loading photograph..."
              : passportAvailable
                ? "Photograph available for review."
                : "No accessible photograph has been uploaded."}
          </p>

          <Button variant="outline" className="w-full">
            <Link
              href={`/photo-uploads?participant=${participant.id}`}
              className="flex items-center"
            >
              Manage Photograph
            </Link>
          </Button>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardContent className="space-y-4 p-5">
          <h3 className="font-semibold">
            Signed Registration Form
          </h3>

          <DocumentPreview
            reference={participant.signedForm}
            participantId={participant.id}
            type="SIGNED_REGISTRATION_FORM"
          />

          <div className="space-y-2 rounded-lg bg-muted/40 p-3">
            <p className="text-sm font-medium">
              Required Signatures
            </p>

            <p className="text-xs text-muted-foreground">
              School Principal
            </p>

            <p className="text-xs text-muted-foreground">
              NSSF Sports Coordinator
            </p>

            <p className="text-xs text-muted-foreground">
              Hon. Commissioner for Education
            </p>
          </div>

          <p className="text-sm text-muted-foreground">
            {signedDocumentLoading
              ? "Loading registration form..."
              : signedFormAvailable
                ? "Document available for manual review."
                : "No accessible registration form uploaded."}
          </p>

          <Button
            variant="outline"
            className="w-full"
          >
            <Link
              href={`/documents?participant=${participant.id}`}
            >
              Manage Documents
            </Link>
          </Button>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardContent className="flex flex-wrap items-center gap-4 p-6">
          <div className="flex size-16 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UserRound className="size-8" />
          </div>

          <div className="flex-1">
            <h2 className="text-xl font-semibold">
              {participantName}
            </h2>

            <p className="text-sm text-muted-foreground">
              {participant.registrationId}
            </p>

            <p className="mt-1 text-sm">
              {participant.schoolName}
            </p>
          </div>

          <ParticipantStatus
            status={participant.verificationStatus}
          />

          <Link
            href={`/participants/${id}`}
            className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            View Full Profile
            <ExternalLink className="ml-2 size-4" />
          </Link>
        </CardContent>
      </Card>

      {!editable && (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-4 text-sm">
          <ShieldCheck className="size-5 shrink-0 text-primary" />

          {canReview
            ? "This participant is already verified."
            : "You have read-only access to verification decisions."}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="shadow-none">
          <CardContent className="space-y-6 p-6">
            <div>
              <h2 className="text-lg font-semibold">
                Verification Checklist
              </h2>

              <p className="text-sm text-muted-foreground">
                {completed} of{" "}
                {VERIFICATION_CHECKLIST_ITEMS.length} completed
              </p>
            </div>

            {VERIFICATION_CHECKLIST_ITEMS.map((item) => (
              <div
                key={item.key}
                className="flex items-start gap-3 rounded-lg border p-4"
              >
                <Checkbox
                  id={item.key}
                  disabled={!editable}
                  checked={checklist[item.key]}
                  onCheckedChange={(checked) =>
                    setChecklist((previous) => ({
                      ...previous,
                      [item.key]: checked === true,
                    }))
                  }
                />

                <div className="space-y-1">
                  <Label htmlFor={item.key}>
                    {item.label}
                  </Label>

                  <p className="text-xs text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}

            <div className="space-y-2">
              <Label htmlFor="remarks">
                Administrative Remarks
              </Label>

              <Textarea
                id="remarks"
                rows={4}
                disabled={!editable}
                value={remarks}
                onChange={(e) =>
                  setRemarks(e.target.value)
                }
                placeholder="Enter review observations..."
              />
            </div>

            <p className="text-xs text-muted-foreground">
              Checklist confirmations are a local review aid and
              are not stored in the verification history.
            </p>

            {editable && (
              <div className="flex flex-wrap gap-3 border-t pt-5">
                <Button
                  disabled={
                    !checklistComplete || !biometricReady || passportLoading || !passportAvailable || signedDocumentLoading || !signedFormAvailable
                  }
                  onClick={() => setDecision("VERIFIED")}
                >
                  <ShieldCheck className="mr-2 size-4" />
                  Approve Participant
                </Button>

                <Button
                  variant="outline"
                  disabled={!remarks.trim()}
                  onClick={() =>
                    setDecision("CORRECTION_REQUIRED")
                  }
                >
                  Request Correction
                </Button>

                <Button
                  variant="destructive"
                  disabled={!remarks.trim()}
                  onClick={() => setDecision("REJECTED")}
                >
                  Reject Participant
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card className="shadow-none">
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center gap-2">
                <Fingerprint className="size-5 text-primary" />

                <h2 className="font-semibold">
                  Biometric Readiness
                </h2>
              </div>

              <div className="rounded-lg border p-3">
                <p className="text-sm font-medium">
                  {BIOMETRIC_STATUS_LABELS[biometricStatus]}
                </p>
              </div>

              {[
                ["Left Thumb", enrollment.leftThumb],
                ["Right Thumb", enrollment.rightThumb],
              ].map(([label, capture]) => (
                <div
                  key={String(label)}
                  className="flex items-center justify-between text-sm"
                >
                  <span>{String(label)}</span>

                  <span
                    className={
                      capture
                        ? "text-emerald-600"
                        : "text-muted-foreground"
                    }
                  >
                    {capture ? "Captured" : "Missing"}
                  </span>
                </div>
              ))}

              {!biometricReady && (
                <div className="flex gap-2 rounded-lg bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                  <AlertCircle className="size-4 shrink-0" />

                  Complete both thumbprints or obtain
                  an approved exemption.
                </div>
              )}

              <Link
                href={`/biometrics/${id}`}
                className="inline-flex h-10 w-full items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                Open Biometrics
              </Link>
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center gap-2">
                <History className="size-5 text-primary" />

                <h2 className="font-semibold">
                  Verification History
                </h2>
              </div>

              {history.map((record) => (
                <div
                  key={record.id}
                  className="space-y-2 border-l-2 border-primary/30 pl-3"
                >
                  <ParticipantStatus
                    status={record.decision}
                  />

                  <p className="text-sm font-medium">
                    {record.reviewerName}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {new Date(
                      record.reviewedAt
                    ).toLocaleString("en-NG")}
                  </p>

                  <p className="text-sm">
                    {record.remarks || "No remarks"}
                  </p>
                </div>
              ))}

              {!history.length && (
                <p className="text-sm text-muted-foreground">
                  No verification decisions recorded.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <AlertDialog
        open={Boolean(decision)}
        onOpenChange={(open) => {
          if (!open) setDecision(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Confirm Verification Decision
            </AlertDialogTitle>

            <AlertDialogDescription>
              You are about to record the decision{" "}
              {decision?.replaceAll("_", " ").toLowerCase()}.
              This action will be added to the participant&apos;s
              verification history.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>

            <AlertDialogAction
              onClick={submitDecision}
              disabled={reviewMutation.isPending}
            >
              {reviewMutation.isPending
                ? "Saving Decision..."
                : "Confirm Decision"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
