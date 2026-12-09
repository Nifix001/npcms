
"use client";

import { useState } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  Fingerprint,
  Usb,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

import { motion } from "motion/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useAdmin } from "@/providers/admin-provider";

import {
  useNPCMSStore,
} from "@/stores/npcms-store";

import {
  useParticipants,
} from "@/features/participants/hooks/use-participants";

import {
  getParticipantName,
} from "@/features/participants/types/participant.types";

import {
  usePermissions,
} from "@/features/authorization/hooks/use-permissions";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import { mockScanner } from "../services/mock-scanner";

import {
  getBiometricStatus,
  BIOMETRIC_STATUS_LABELS,
  type ThumbPosition,
  type ExemptionReason,
  type FingerprintCapture,
} from "../types/biometric.types";

import {
  DocumentUpload,
} from "@/features/documents/components/document-upload";


// import {
//   useParticipantDocument,
// } from "@/features/documents/hooks/use-participant-document";



export function BiometricEnrollmentPage({
  id,
}: {
  id: string;
}) {
  const { admin } = useAdmin();

  const { can, canVerifyState } = usePermissions();

  const participant = useParticipants().find(
    (p) => p.id === id
  );

  const exemption = useNPCMSStore(
    (state) =>
      state.biometricExemptions.find(
        (item) => item.participantId === id
      )
  );

  // const documents = useNPCMSStore(
  //   (state) => state.documents
  // );

  // const latestEvidence = documents.find(
  //   (document) =>
  //     document.participantId === id &&
  //     document.type ===
  //     "BIOMETRIC_EXEMPTION_EVIDENCE"
  // );

  // const activeEvidenceReference =
  //   exemption?.status === "PENDING" ||
  //     exemption?.status === "APPROVED"
  //     ? exemption.evidenceReference
  //     : latestEvidence?.reference ?? "";

  // const {
  //   document: exemptionDocument,
  //   loading: exemptionDocumentLoading,
  // } = useParticipantDocument(
  //   activeEvidenceReference,
  //   participant?.id ?? "",
  //   "BIOMETRIC_EXEMPTION_EVIDENCE"
  // );



  const enrollment = useNPCMSStore(
    (state) =>
      state.biometricEnrollments.find(
        (item) => item.participantId === id
      )
  );

  const saveFingerprint = useNPCMSStore(
    (state) => state.saveFingerprint
  );

  const requestExemption = useNPCMSStore(
    (state) => state.requestBiometricExemption
  );

  const reviewExemption = useNPCMSStore(
    (state) => state.reviewBiometricExemption
  );

  const [connected, setConnected] = useState(
    () => mockScanner.isConnected()
  );

  const [connecting, setConnecting] = useState(false);

  const [capturing, setCapturing] =
    useState<ThumbPosition | null>(null);

  const [showExemption, setShowExemption] =
    useState(false);

  const [reason, setReason] =
    useState<ExemptionReason>("PHYSICAL_LIMITATION");

  const [description, setDescription] = useState("");
  const [evidence, setEvidence] = useState("");
  const [reviewRemarks, setReviewRemarks] = useState("");

  if (!participant) {
    return (
      <div className="space-y-4 rounded-xl border bg-card p-10 text-center">
        <h2 className="text-xl font-semibold">
          Participant unavailable
        </h2>

        <Link
          href="/biometrics"
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
        >
          Back to Biometrics
        </Link>
      </div>
    );
  }

  const canApproveExemption =
    can(PERMISSIONS.BIOMETRICS_APPROVE_EXEMPTION) &&
    canVerifyState(participant.stateId);

  const canRejectExemption =
    can(PERMISSIONS.BIOMETRICS_REJECT_EXEMPTION) &&
    canVerifyState(participant.stateId);

  const status = getBiometricStatus(
    enrollment,
    exemption
  );

  const capturedCount =
    Number(Boolean(enrollment?.leftThumb)) +
    Number(Boolean(enrollment?.rightThumb));

  const activeExemption =
    exemption?.status === "PENDING" ||
    exemption?.status === "APPROVED";


  async function toggleScanner() {
    setConnecting(true);

    try {
      if (mockScanner.isConnected()) {
        await mockScanner.disconnect();
        setConnected(false);

        toast.info("Demo scanner disconnected.");
      } else {
        await mockScanner.connect();
        setConnected(true);

        toast.success("Demo scanner connected.");
      }
    } catch {
      toast.error("Unable to connect scanner.");
    } finally {
      setConnecting(false);
    }
  }

  async function captureThumb(
    position: ThumbPosition
  ) {
    setCapturing(position);

    try {
      const result = await mockScanner.capture(position);

      if (result.source !== "SIMULATED") {
        throw new Error(
          "Hardware captures cannot be saved through the demo enrollment workflow."
        );
      }

      const capture: FingerprintCapture = {
        id: result.id,
        position: result.position,
        quality: result.quality,
        capturedAt: result.capturedAt,
        capturedBy: admin.id,
        deviceId: result.deviceId,
        simulated: true,
      };

      saveFingerprint(id, capture, admin);

      toast.success(
        `${position === "LEFT" ? "Left" : "Right"} thumbprint enrolled.`
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Fingerprint capture failed."
      );
    } finally {
      setCapturing(null);
    }
  }

  function submitExemption() {
    try {
      requestExemption(
        id,
        reason,
        description,
        evidence,
        admin
      );

      setShowExemption(false);
      setDescription("");
      setEvidence("");

      toast.success("Exemption request submitted.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to submit exemption."
      );
    }
  }

  function submitExemptionReview(
    decision: "APPROVED" | "REJECTED"
  ) {
    if (!exemption) return;

     const allowed =
      decision === "APPROVED"
        ? canApproveExemption
        : canRejectExemption;

    if (!allowed) {
      toast.error("You do not have permission to perform this action.");
      return;
    }

    try {
      reviewExemption(
        exemption.id,
        decision,
        reviewRemarks,
        admin
      );

      setReviewRemarks("");

      toast.success("Exemption decision recorded.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to review exemption."
      );
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        href="/biometrics"
        className="inline-flex h-9 items-center justify-center rounded-md px-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
      >
        <ArrowLeft className="mr-2 size-4" />
        Back to Biometrics
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Biometric Enrolment
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            {getParticipantName(participant)}
            {" · "}
            {participant.registrationId}
          </p>
        </div>

        <Badge variant="outline">
          {BIOMETRIC_STATUS_LABELS[status]}
        </Badge>
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
        <AlertCircle className="mt-0.5 size-5 shrink-0 text-amber-600" />

        <div>
          <p className="text-sm font-medium">
            Development Simulation
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            This scanner is simulated. No actual
            fingerprint images or templates are collected.
          </p>
        </div>
      </div>

      <Card className="shadow-none">
        <CardContent className="flex flex-wrap items-center gap-4 p-5">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Usb className="size-6" />
          </div>

          <div className="flex-1">
            <h2 className="font-semibold">
              NPCMS Demo Scanner
            </h2>

            <div className="mt-1 flex items-center gap-2">
              <span
                className={`size-2 rounded-full ${connected
                    ? "bg-emerald-500"
                    : "bg-muted-foreground"
                  }`}
              />

              <p className="text-sm text-muted-foreground">
                {connected ? "Connected" : "Disconnected"}
              </p>
            </div>
          </div>

          <Button
            variant={connected ? "outline" : "default"}
            disabled={connecting || Boolean(capturing)}
            onClick={toggleScanner}
          >
            {connecting && (
              <Loader2 className="mr-2 size-4 animate-spin" />
            )}

            {connected ? "Disconnect" : "Connect Scanner"}
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-5 sm:grid-cols-2">
        {(["LEFT", "RIGHT"] as const).map((position) => {
          const capture =
            position === "LEFT"
              ? enrollment?.leftThumb
              : enrollment?.rightThumb;

          const isCapturing = capturing === position;

          return (
            <Card
              key={position}
              className="shadow-none"
            >
              <CardContent className="space-y-5 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">
                    {position === "LEFT" ? "Left" : "Right"} Thumbprint
                  </h2>

                  <Badge variant="outline">
                    {capture ? "Captured" : "Not Captured"}
                  </Badge>
                </div>

                <div className="relative flex h-52 items-center justify-center overflow-hidden rounded-xl border border-dashed bg-muted/30">
                  <Fingerprint
                    className={`size-28 ${capture
                        ? "text-emerald-500"
                        : "text-muted-foreground/40"
                      }`}
                    strokeWidth={1.2}
                  />

                  {isCapturing && (
                    <motion.div
                      className="absolute left-0 right-0 h-1 bg-emerald-500 shadow-[0_0_20px_#22c55e]"
                      animate={{
                        top: ["10%", "90%", "10%"],
                      }}
                      transition={{
                        duration: 1.2,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    />
                  )}

                  {capture && !isCapturing && (
                    <CheckCircle2 className="absolute right-4 top-4 size-6 text-emerald-600" />
                  )}
                </div>

                {capture && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Simulated Quality
                      </span>

                      <span className="font-medium">
                        {capture.quality}%
                      </span>
                    </div>

                    <Progress value={capture.quality} />

                    <p className="text-xs text-muted-foreground">
                      Captured{" "}
                      {new Date(
                        capture.capturedAt
                      ).toLocaleString("en-NG")}
                    </p>
                  </div>
                )}

                <Button
                  className="w-full"
                  variant={capture ? "outline" : "default"}
                  disabled={
                    !connected ||
                    Boolean(capturing) ||
                    activeExemption
                  }
                  onClick={() => captureThumb(position)}
                >
                  {isCapturing ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Capturing...
                    </>
                  ) : (
                    <>
                      <Fingerprint className="mr-2 size-4" />

                      {capture
                        ? "Recapture Thumbprint"
                        : "Capture Thumbprint"}
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="shadow-none">
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">
              Enrolment Progress
            </h2>

            <span className="text-sm font-medium">
              {capturedCount}/2 Thumbprints
            </span>
          </div>

          <Progress value={capturedCount * 50} />

          {status === "ENROLLED" && (
            <div className="flex items-center gap-2 text-sm text-emerald-600">
              <CheckCircle2 className="size-5" />
              Biometric enrolment completed successfully.
            </div>
          )}

          {status === "EXEMPTED" && (
            <div className="flex items-center gap-2 text-sm text-emerald-600">
              <ShieldCheck className="size-5" />
              Approved biometric exemption.
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardContent className="space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">
                Biometric Exemption
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Document exceptional enrolment circumstances.
              </p>
            </div>

            {!activeExemption && capturedCount < 2 && (
              <Button
                variant="outline"
                onClick={() =>
                  setShowExemption(!showExemption)
                }
              >
                {showExemption
                  ? "Cancel Request"
                  : "Request Exemption"}
              </Button>
            )}
          </div>

          {showExemption && !activeExemption && (
            <div className="space-y-4 rounded-lg border p-4">
              <div className="space-y-2">
                <Label>Exemption Reason</Label>

                <Select
                  value={reason}
                  onValueChange={(value) =>
                    setReason(value as ExemptionReason)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="PHYSICAL_LIMITATION">
                      Physical Limitation
                    </SelectItem>

                    <SelectItem value="PERSISTENT_CAPTURE_FAILURE">
                      Persistent Capture Failure
                    </SelectItem>

                    <SelectItem value="OTHER">
                      Other Documented Circumstance
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">
                  Explanation
                </Label>

                <Textarea
                  id="description"
                  rows={4}
                  value={description}
                  onChange={(e) =>
                    setDescription(e.target.value)
                  }
                  placeholder="Explain why an exemption is required..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="evidence">
                  Supporting Evidence Reference
                </Label>

                <DocumentUpload
                  key={`${participant.id}-exemption`}
                  participantId={participant.id}
                  type="BIOMETRIC_EXEMPTION_EVIDENCE"
                  onUploaded={setEvidence}
                />

                <p className="text-xs text-muted-foreground">
                  Supporting evidence is uploaded to private
                  storage and is accessible to authorized administrators.
                </p>
              </div>

              <Button
                disabled={
                  description.trim().length < 10 ||
                  !evidence.trim()
                }
                onClick={submitExemption}
              >
                Submit Exemption Request
              </Button>
            </div>
          )}

          {exemption && (
            <div className="space-y-4 rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">
                  Latest Exemption Request
                </p>

                <Badge variant="outline">
                  {exemption.status}
                </Badge>
              </div>

              <p className="text-sm">
                {exemption.reason.replaceAll("_", " ")}
              </p>

              <p className="text-sm text-muted-foreground">
                {exemption.description}
              </p>

              <p className="text-xs text-muted-foreground">
                Evidence: {exemption.evidenceReference}
              </p>

              {exemption.reviewRemarks && (
                <p className="text-sm">
                  Review remarks: {exemption.reviewRemarks}
                </p>
              )}

              {exemption.status === "PENDING" &&
                (canApproveExemption || canRejectExemption) && (
                  <div className="space-y-3 border-t pt-4">
                    <Label htmlFor="exemption-remarks">
                      State Administrator Remarks
                    </Label>

                    <Textarea
                      id="exemption-remarks"
                      value={reviewRemarks}
                      onChange={(e) =>
                        setReviewRemarks(e.target.value)
                      }
                      placeholder="Enter exemption review remarks..."
                    />

                    <div className="flex flex-wrap gap-3">
                      {/* <Button
                        disabled={!reviewRemarks.trim()}
                        onClick={() =>
                          submitExemptionReview("APPROVED")
                        }
                      >
                        Approve Exemption
                      </Button> */}
                        {canApproveExemption && (
                          <Button
                            disabled={!reviewRemarks.trim()}
                            onClick={() => submitExemptionReview("APPROVED")}
                          >
                            Approve Exemption
                          </Button>
                        )}

{/* 
                      <Button
                        variant="destructive"
                        disabled={!reviewRemarks.trim()}
                        onClick={() =>
                          submitExemptionReview("REJECTED")
                        }
                      >
                        Reject Exemption
                      </Button> */}

                      {canRejectExemption && (
                        <Button
                          variant="destructive"
                          disabled={!reviewRemarks.trim()}
                          onClick={() => submitExemptionReview("REJECTED")}
                        >
                          Reject Exemption
                        </Button>
                      )}
                    </div>
                  </div>
                )}

              {/* {exemption.status === "PENDING" &&
                !canReview && (
                  <p className="text-sm text-muted-foreground">
                    Awaiting review by the assigned state administrator.
                  </p>
                )} */}
                {exemption.status === "PENDING" &&
                !canApproveExemption &&
                !canRejectExemption && (
                  <p className="text-sm text-muted-foreground">
                    Awaiting review by the assigned state administrator.
                  </p>
                )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button>
          <Link href={`/verification/${id}`} className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90">
            Open Verification Review
          </Link>
        </Button>
      </div>
    </div>
  );
}
