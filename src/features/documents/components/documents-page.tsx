"use client";

import {
  useState,
} from "react";

import Link from "next/link";

import {
  Users,
  FileCheck,
  FileWarning,
  Fingerprint,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  Input,
} from "@/components/ui/input";

import {
  Badge,
} from "@/components/ui/badge";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  StatCard,
} from "@/features/dashboard/components/stat-card";

import {
  useParticipants,
} from "@/features/participants/hooks/use-participants";

import {
  getParticipantName,
} from "@/features/participants/types/participant.types";

import {
  ParticipantStatus,
} from "@/features/participants/components/participant-status";

import {
  ParticipantPhoto,
} from "@/features/photos/components/participant-photo";

import {
  NIGERIAN_STATES,
  getStateName,
} from "@/constants/states";

import {
  useAdmin,
} from "@/providers/admin-provider";

import {
  useNPCMSStore,
} from "@/stores/npcms-store";

import {
  getDocumentId,
} from "../services/document-storage";

import {
  DocumentUpload,
} from "./document-upload";

import {
  DocumentHistory,
} from "./document-history";

const PAGE_SIZE = 10;

interface DocumentsPageProps {
  initialParticipantId?: string;
}

export function DocumentsPage({
  initialParticipantId = "",
}: DocumentsPageProps) {
  const { admin, isNationalAdmin } =
    useAdmin();

  const participants = useParticipants();

  const documents = useNPCMSStore(
    (state) => state.documents
  );

  const [selectedId, setSelectedId] =
    useState(initialParticipantId);

  const [search, setSearch] =
    useState("");

  const [stateFilter, setStateFilter] =
    useState("all");

  const [documentFilter, setDocumentFilter] =
    useState("all");

  const [page, setPage] = useState(1);

  const selected = participants.find(
    (item) => item.id === selectedId
  );

  const scopedDocuments = documents.filter(
    (item) =>
      isNationalAdmin ||
      item.stateId === admin.stateId
  );

  const evidenceParticipants = new Set(
    scopedDocuments
      .filter(
        (item) =>
          item.type ===
          "BIOMETRIC_EXEMPTION_EVIDENCE"
      )
      .map((item) => item.participantId)
  );

  const signedForms = participants.filter(
    (item) =>
      !!getDocumentId(item.signedForm)
  ).length;

  const missingForms =
    participants.length - signedForms;

  const evidenceCount =
    participants.filter(
      (item) =>
        evidenceParticipants.has(item.id)
    ).length;

  const filtered = participants.filter(
    (participant) => {
      const hasSignedForm =
        !!getDocumentId(
          participant.signedForm
        );

      const hasEvidence =
        evidenceParticipants.has(
          participant.id
        );

      const matchesSearch = [
        getParticipantName(participant),
        participant.registrationId,
        participant.schoolName,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesState =
        stateFilter === "all" ||
        participant.stateId === stateFilter;

      const matchesDocument =
        documentFilter === "all" ||
        (
          documentFilter === "uploaded" &&
          hasSignedForm
        ) ||
        (
          documentFilter === "missing" &&
          !hasSignedForm
        ) ||
        (
          documentFilter === "exemption" &&
          hasEvidence
        );

      return (
        matchesSearch &&
        matchesState &&
        matchesDocument
      );
    }
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(
    page,
    totalPages
  );

  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  if (selected) {
    return (
      <div className="space-y-6">
        <Button
          variant="ghost"
          onClick={() => setSelectedId("")}
        >
          <ArrowLeft className="mr-2 size-4" />
          Back to Documents
        </Button>

        <div className="rounded-xl bg-linear-to-r from-[#064E3B] to-[#00843D] p-6 text-white">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <ParticipantPhoto
              reference={selected.passportPhoto}
              participantId={selected.id}
              name={getParticipantName(selected)}
              className="h-28 w-24 shrink-0"
            />

            <div className="flex-1">
              <p className="text-xs text-emerald-200">
                {selected.registrationId}
              </p>

              <h1 className="mt-2 text-2xl font-bold">
                {getParticipantName(selected)}
              </h1>

              <p className="mt-2 text-sm text-emerald-100">
                {selected.schoolName}
                {" · "}
                {getStateName(selected.stateId)}
              </p>

              <div className="mt-3">
                <ParticipantStatus
                  status={
                    selected.verificationStatus
                  }
                />
              </div>
            </div>

            <Link
              href={`/participants/${selected.id}`}
              className="inline-flex h-10 items-center justify-center rounded-md bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground shadow-sm transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              View Participant
            </Link>
          </div>
        </div>

        <div className="rounded-lg border bg-muted/30 p-4 text-sm">
          The signed registration form must
          contain the School Principal, NSSF
          Sports Coordinator and Commissioner
          for Education signatures.
        </div>

        <div className="grid gap-5 xl:grid-cols-2">
          <DocumentUpload
            key={`${selected.id}-signed`}
            participant={selected}
            type="SIGNED_REGISTRATION_FORM"
          />

          <DocumentUpload
            key={`${selected.id}-exemption`}
            participant={selected}
            type="BIOMETRIC_EXEMPTION_EVIDENCE"
          />
        </div>

        <DocumentHistory
          key={selected.id}
          participantId={selected.id}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Documents Management
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Manage signed registration forms and
          biometric exemption evidence.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Participants"
          value={participants.length}
          description="Registered participants"
          icon={Users}
          variant="blue"
        />

        <StatCard
          title="Signed Form References"
          value={signedForms}
          description="Participants with saved references"
          icon={FileCheck}
          variant="green"
        />

        <StatCard
          title="Missing Form References"
          value={missingForms}
          description="Participants requiring forms"
          icon={FileWarning}
          variant="amber"
        />

        <StatCard
          title="Exemption Evidence"
          value={evidenceCount}
          description="Participants with supporting evidence"
          icon={Fingerprint}
          variant="purple"
        />
      </div>

      <Card className="shadow-none">
        <CardContent className="space-y-5 p-5">
          <div className="flex flex-col gap-3 lg:flex-row">
            <Input
              placeholder="Search participant, school or registration ID..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />

            {isNationalAdmin && (
              <select
                aria-label="Filter by state"
                value={stateFilter}
                onChange={(event) => {
                  setStateFilter(
                    event.target.value
                  );

                  setPage(1);
                }}
                className="h-10 rounded-md border bg-background px-3 text-sm"
              >
                <option value="all">
                  All States
                </option>

                {NIGERIAN_STATES.map(
                  (state) => (
                    <option
                      key={state.code}
                      value={state.code}
                    >
                      {state.name}
                    </option>
                  )
                )}
              </select>
            )}

            <select
              aria-label="Filter documents"
              value={documentFilter}
              onChange={(event) => {
                setDocumentFilter(
                  event.target.value
                );

                setPage(1);
              }}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              <option value="all">
                All Participants
              </option>

              <option value="uploaded">
                Signed Form Reference Saved
              </option>

              <option value="missing">
                Missing Signed Form
              </option>

              <option value="exemption">
                With Exemption Evidence
              </option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>
                    Participant
                  </TableHead>

                  <TableHead>School</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Signed Form</TableHead>
                  <TableHead>Exemption Evidence</TableHead>
                  <TableHead>Verification</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {visible.map((participant) => {
                  const hasForm =
                    !!getDocumentId(
                      participant.signedForm
                    );

                  const hasEvidence =
                    evidenceParticipants.has(
                      participant.id
                    );

                  return (
                    <TableRow
                      key={participant.id}
                    >
                      <TableCell>
                        <p className="font-medium">
                          {getParticipantName(
                            participant
                          )}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {participant.registrationId}
                        </p>
                      </TableCell>

                      <TableCell>
                        {participant.schoolName}
                      </TableCell>

                      <TableCell>
                        {getStateName(
                          participant.stateId
                        )}
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            hasForm
                              ? "bg-emerald-500/10 text-emerald-600"
                              : "bg-amber-500/10 text-amber-600"
                          }
                        >
                          {hasForm
                            ? "Reference Saved"
                            : "Missing"}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <Badge variant="outline">
                          {hasEvidence
                            ? "Reference Saved"
                            : "Not Uploaded"}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <ParticipantStatus
                          status={
                            participant.verificationStatus
                          }
                        />
                      </TableCell>

                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setSelectedId(
                              participant.id
                            )
                          }
                        >
                          <FolderOpen className="mr-2 size-4" />

                          Manage
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}

                {!visible.length && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="h-24 text-center text-muted-foreground"
                    >
                      No matching participants.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {filtered.length} participants
            </p>

            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="outline"
                aria-label="Previous page"
                disabled={currentPage === 1}
                onClick={() =>
                  setPage(currentPage - 1)
                }
              >
                <ChevronLeft className="size-4" />
              </Button>

              <span className="text-sm">
                {currentPage} / {totalPages}
              </span>

              <Button
                size="icon"
                variant="outline"
                aria-label="Next page"
                disabled={
                  currentPage === totalPages
                }
                onClick={() =>
                  setPage(currentPage + 1)
                }
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <DocumentHistory />
    </div>
  );
}
