"use client";

import Link from "next/link";

import {
  ArrowLeft,
  Pencil,
  UserRound,
  Fingerprint,
  ShieldCheck,
  ImagePlus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import { useParticipantQuery } from "../hooks/use-participant-queries";
import { ParticipantStatus } from "./participant-status";
import { useAdmin } from "@/providers/admin-provider";

import {
  ParticipantPhoto,
} from "@/features/photos/components/participant-photo";

import {
  DocumentPreview,
} from "@/features/documents/components/document-preview";

import {
  useNPCMSStore,
} from "@/stores/npcms-store";

import {
  ParticipantIdCardManagement,
} from "@/features/id-cards/components/participant-id-card-management";

function InformationGrid({
  items,
}: {
  items: { label: string; value: string }[];
}) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item.label}>
          <p className="text-xs text-muted-foreground">
            {item.label}
          </p>

          <p className="mt-2 wrap-break-word text-sm font-medium">
            {item.value || "Not provided"}
          </p>
        </div>
      ))}
    </div>
  );
}

interface ParticipantDetailsProps {
  id: string;
  canGenerateIdCards: boolean;
  idCardScopeKey: string;
}

export function ParticipantDetails({
  id,
  canGenerateIdCards,
  idCardScopeKey,
}: ParticipantDetailsProps) {
  const {
    data: participant,
    isPending,
    isError,
  } = useParticipantQuery(id);

  const { isNationalAdmin } = useAdmin();

  const documents = useNPCMSStore(
    (state) => state.documents
  );

  const exemptions = useNPCMSStore(
    (state) => state.biometricExemptions
  );

  if (isPending) {
    return (
      <Card>
        <CardContent className="p-10 text-center">
          Loading participant details...
        </CardContent>
      </Card>
    );
  }

  if (isError || !participant) {
    return (
      <Card>
        <CardContent className="space-y-4 p-10 text-center">
          <UserRound className="mx-auto size-12 text-muted-foreground" />

          <h2 className="text-xl font-semibold">
            Participant unavailable
          </h2>

          <p className="text-sm text-muted-foreground">
            This participant does not exist or is outside
            your assigned jurisdiction.
          </p>

          <Button>
            <Link
              href="/participants"
              className="flex items-center"
            >
              Back to Participants
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const fullName = [
    participant.surname,
    participant.firstName,
    participant.otherNames,
  ]
    .filter(Boolean)
    .join(" ");

  const exemption = exemptions.find(
    (item) => item.participantId === id
  );

  const latestEvidence = documents.find(
    (item) =>
      item.participantId === id &&
      item.type === "BIOMETRIC_EXEMPTION_EVIDENCE"
  );

  const exemptionEvidenceReference =
    exemption?.status === "PENDING" ||
      exemption?.status === "APPROVED"
      ? exemption.evidenceReference
      : latestEvidence?.reference ?? "";

  return (
    <div className="space-y-6">

      {/* Back navigation */}

      <Button variant="ghost">
        <Link
          href="/participants"
          className="flex items-center"
        >
          <ArrowLeft className="mr-2 size-4" />

          Back to Participants
        </Link>
      </Button>

      {/* Participant profile header */}

      <div className="rounded-xl bg-linear-to-r from-[#064E3B] to-[#00843D] p-6 text-white sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

          <ParticipantPhoto
            reference={participant.passportPhoto}
            participantId={participant.id}
            name={fullName}
            className="h-36 w-28 shrink-0"
          />

          <div className="flex-1">
            <p className="text-xs tracking-wider text-emerald-200">
              {participant.registrationId}
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              {fullName}
            </h1>

            <p className="mt-2 text-sm text-emerald-100">
              {participant.schoolName} ·{" "}
              {participant.stateName}
            </p>

            <div className="mt-3 inline-block rounded-full bg-white px-1">
              <ParticipantStatus
                status={participant.verificationStatus}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Participant actions */}

      <div className="flex flex-wrap gap-3">

        <Button>
          <Link
            href={`/participants/${id}/edit`}
            className="flex items-center"
          >
            <Pencil className="mr-2 size-4" />

            Edit Participant
          </Link>
        </Button>

        <Button variant="outline">
          <Link
            href={`/photo-uploads?participant=${encodeURIComponent(
              participant.id
            )}`}
          >
            <ImagePlus className="mr-2 size-4" />

            {participant.passportPhoto
              ? "Replace Photograph"
              : "Upload Photograph"}
          </Link>
        </Button>

        <Button variant="outline">
          <Link
            href={`/biometrics/${participant.id}`}
            className="flex items-center"
          >
            <Fingerprint className="mr-2 size-4" />

            Manage Biometrics
          </Link>
        </Button>

        <Button>
          <Link
            href={`/verification/${participant.id}`}
            className="flex items-center"
          >
            <ShieldCheck className="mr-2 size-4" />

            {isNationalAdmin
              ? "View Verification"
              : "Review Participant"}
          </Link>
        </Button>

      </div>

      {/* Participant details tabs */}

      <Tabs defaultValue="personal">
        <div className="overflow-x-auto">
          <TabsList className="h-auto min-w-max">

            <TabsTrigger value="personal">
              Personal
            </TabsTrigger>

            <TabsTrigger value="school">
              School
            </TabsTrigger>

            <TabsTrigger value="sports">
              Sports
            </TabsTrigger>

            <TabsTrigger value="documents">
              Documents
            </TabsTrigger>

            <TabsTrigger value="biometrics">
              Biometrics
            </TabsTrigger>

            <TabsTrigger value="verification">
              Verification
            </TabsTrigger>

          </TabsList>
        </div>

        <Card className="mt-4 shadow-none">
          <CardContent className="p-6">

            {/* Personal information */}

            <TabsContent value="personal">
              <InformationGrid
                items={[
                  {
                    label: "Surname",
                    value: participant.surname,
                  },
                  {
                    label: "First Name",
                    value: participant.firstName,
                  },
                  {
                    label: "Other Names",
                    value: participant.otherNames,
                  },
                  {
                    label: "Nickname",
                    value: participant.nickname,
                  },
                  {
                    label: "Date of Birth",
                    value: participant.dateOfBirth,
                  },
                  {
                    label: "Gender",
                    value: participant.gender,
                  },
                  {
                    label: "Nationality",
                    value: participant.nationality,
                  },
                  {
                    label: "Place of Birth",
                    value: participant.placeOfBirth,
                  },
                  {
                    label: "Email",
                    value: participant.email,
                  },
                  {
                    label: "Phone",
                    value: participant.phone,
                  },
                  {
                    label: "National Identification Number",
                    value: participant.ninLast4
                      ? `*******${participant.ninLast4}`
                      : "No NIN on record",
                  },
                ]}
              />
            </TabsContent>

            {/* School information */}

            <TabsContent value="school">
              <InformationGrid
                items={[
                  {
                    label: "State / FCT",
                    value: participant.stateName,
                  },
                  {
                    label: "School",
                    value: participant.schoolName,
                  },
                  {
                    label: "Address",
                    value: participant.schoolAddress,
                  },
                  {
                    label: "Admission Number",
                    value: participant.admissionNumber,
                  },
                  {
                    label: "Year Admitted",
                    value: participant.yearAdmitted,
                  },
                ]}
              />
            </TabsContent>

            {/* Sports information */}

            <TabsContent value="sports">
              <InformationGrid
                items={[
                  {
                    label: "Height",
                    value: `${participant.height} cm`,
                  },
                  {
                    label: "Weight",
                    value: `${participant.weight} kg`,
                  },
                  {
                    label: "Shoe Size",
                    value: participant.shoeSize,
                  },
                  {
                    label: "Shirt Size",
                    value: participant.shirtSize,
                  },
                  {
                    label: "Hobbies",
                    value: participant.hobbies,
                  },
                  {
                    label: "Registered Sports and Events",
                    value: participant.sportEntries
                      .map((entry) =>
                        entry.eventName
                          ? `${entry.sportName} — ${entry.eventName}`
                          : entry.sportName
                      )
                      .join(", "),
                  },
                ]}
              />
            </TabsContent>

            {/* Participant documents */}

            <TabsContent value="documents">
              <div className="space-y-5">

                <div className="rounded-lg border p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">

                    <ParticipantPhoto
                      reference={participant.passportPhoto}
                      participantId={participant.id}
                      name={fullName}
                      className="h-32 w-24 shrink-0"
                    />

                    <div className="flex-1">
                      <h3 className="font-medium">
                        Passport Photograph
                      </h3>

                      <p className="mt-2 text-sm text-muted-foreground">
                        Manage the participant&apos;s official
                        passport photograph.
                      </p>
                    </div>

                    <Link
                      href={`/photo-uploads?participant=${participant.id}`}
                      className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      Manage Photograph
                    </Link>

                  </div>
                </div>

                <DocumentPreview
                  reference={participant.signedForm}
                  participantId={participant.id}
                  type="SIGNED_REGISTRATION_FORM"
                />

                <DocumentPreview
                  reference={exemptionEvidenceReference}
                  participantId={participant.id}
                  type="BIOMETRIC_EXEMPTION_EVIDENCE"
                />

                <Link
                  href={`/documents?participant=${participant.id}`}
                  className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  Manage Supporting Documents
                </Link>

              </div>
            </TabsContent>

            {/* Biometric information */}

            <TabsContent value="biometrics">
              <div className="space-y-5">

                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    {
                      label: "Left Thumbprint",
                      enrolled: participant.biometrics.leftThumb,
                    },
                    {
                      label: "Right Thumbprint",
                      enrolled: participant.biometrics.rightThumb,
                    },
                  ].map((finger) => (
                    <div
                      key={finger.label}
                      className="rounded-xl border p-8 text-center"
                    >
                      <Fingerprint
                        className={`mx-auto mb-4 size-16 ${finger.enrolled
                            ? "text-emerald-500"
                            : "text-muted-foreground"
                          }`}
                      />

                      <h3 className="font-semibold">
                        {finger.label}
                      </h3>

                      <p className="mt-2 text-sm text-muted-foreground">
                        {finger.enrolled
                          ? "Enrolled (Demo)"
                          : "Not Enrolled"}
                      </p>
                    </div>
                  ))}
                </div>

                <InformationGrid
                  items={[
                    {
                      label: "Biometric Status",
                      value:
                        participant.biometricStatus.replaceAll(
                          "_",
                          " "
                        ),
                    },
                    {
                      label: "Exemption Reason",
                      value:
                        participant.biometrics.exemptionReason,
                    },
                    {
                      label: "Exemption Approved",
                      value:
                        participant.biometrics.exemptionApproved
                          ? "Yes"
                          : "No",
                    },
                  ]}
                />

              </div>
            </TabsContent>

            {/* Verification information */}

            <TabsContent value="verification">
              <div className="space-y-6">

                <ParticipantStatus
                  status={participant.verificationStatus}
                />

                <InformationGrid
                  items={[
                    {
                      label: "Verified By",
                      value: participant.verifiedBy ?? "",
                    },
                    {
                      label: "Verification Date",
                      value: participant.verifiedAt ?? "",
                    },
                    {
                      label: "Remarks",
                      value: participant.verificationRemarks,
                    },
                    {
                      label: "Registered By",
                      value: participant.createdBy,
                    },
                    {
                      label: "Registration Date",
                      value: participant.createdAt,
                    },
                  ]}
                />

                <Button variant="outline">
                  <Link
                    href={`/verification?participant=${id}`}
                    className="flex items-center"
                  >
                    Open Verification
                  </Link>
                </Button>

              </div>
            </TabsContent>

          </CardContent>
        </Card>
      </Tabs>


      <section
        id="participant-id-card-management"
        className="scroll-mt-24"
      >
        <ParticipantIdCardManagement
          participantId={participant.id}
          participantName={fullName}
          scopeKey={idCardScopeKey}
          canGenerate={canGenerateIdCards}
        />
      </section>


    </div>
  );
}