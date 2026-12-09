"use client";

import { useState } from "react";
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
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { StatCard } from "@/features/dashboard/components/stat-card";
import { ParticipantStatus } from "@/features/participants/components/participant-status";
import { ParticipantPhoto } from "@/features/photos/components/participant-photo";

import {
  NIGERIAN_STATES,
  getStateName,
} from "@/constants/states";

import { useAdmin } from "@/providers/admin-provider";

import {
  useDocumentManagementParticipants,
  useDocumentManagementSummary,
  useDocumentManagementParticipant,
} from "../hooks/use-document-management";

import type {
  DocumentManagementFilter,
} from "../types/document-management.types";

import { DocumentUpload } from "./document-upload";
import { DocumentHistory } from "./document-history";

const PAGE_SIZE = 10;

interface DocumentsPageProps {
  initialParticipantId?: string;
}

function getDocumentParticipantName(participant: {
  surname: string;
  firstName: string;
  otherNames: string;
}) {
  return [
    participant.surname,
    participant.firstName,
    participant.otherNames,
  ].filter(Boolean).join(" ");
}

export function DocumentsPage({
  initialParticipantId = "",
}: DocumentsPageProps) {
  const { isNationalAdmin } = useAdmin();

  const [selectedId, setSelectedId] =
    useState(initialParticipantId);

  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("all");

  const [documentFilter, setDocumentFilter] =
    useState<DocumentManagementFilter>("all");

  const [page, setPage] = useState(1);

  // Load the participant list from Supabase.
  const participantsQuery = useDocumentManagementParticipants({
    search,
    stateCode: stateFilter,
    documentFilter,
    page,
    pageSize: PAGE_SIZE,
  });

  // Load dashboard totals independently of the current filters.
  const summaryQuery = useDocumentManagementSummary();

  // This also supports direct links to participants outside
  // the current search result page.
  const selectedQuery =
    useDocumentManagementParticipant(selectedId);

  const participants = participantsQuery.data?.data ?? [];
  const total = participantsQuery.data?.total ?? 0;

  const summary = summaryQuery.data;

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const selected = selectedQuery.data;

  if (selectedId && selectedQuery.isLoading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
        Loading participant documents...
      </div>
    );
  }

  if (selectedId && !selected) {
    return (
      <div className="space-y-4">
        <Button
          variant="ghost"
          onClick={() => setSelectedId("")}
        >
          <ArrowLeft className="mr-2 size-4" />
          Back to Documents
        </Button>

        <Card className="shadow-none">
          <CardContent className="p-6 text-sm text-muted-foreground">
            {selectedQuery.error instanceof Error
              ? selectedQuery.error.message
              : "Participant could not be found or is not accessible."}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (selected) {
    const participantName =
      getDocumentParticipantName(selected);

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
              name={participantName}
              className="h-28 w-24 shrink-0"
            />

            <div className="flex-1">
              <p className="text-xs text-emerald-200">
                {selected.registrationId}
              </p>

              <h1 className="mt-2 text-2xl font-bold">
                {participantName}
              </h1>

              <p className="mt-2 text-sm text-emerald-100">
                {selected.schoolName}
                {" · "}
                {getStateName(selected.stateId)}
              </p>

              <div className="mt-3">
                <ParticipantStatus
                  status={selected.verificationStatus}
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
          The signed registration form must contain the School
          Principal, NSSF Sports Coordinator and Commissioner
          for Education signatures.
        </div>

        <div className="grid gap-5 xl:grid-cols-2">
          <DocumentUpload
            key={`${selected.id}-signed`}
            participantId={selected.id}
            type="SIGNED_REGISTRATION_FORM"
            currentDocumentId={selected.signedFormDocumentId}
          />

          <DocumentUpload
            key={`${selected.id}-exemption`}
            participantId={selected.id}
            type="BIOMETRIC_EXEMPTION_EVIDENCE"
            evidenceCount={selected.exemptionEvidenceCount}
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
          Manage signed registration forms and biometric exemption evidence.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Participants"
          value={summary?.totalParticipants ?? 0}
          description="Registered participants"
          icon={Users}
          variant="blue"
        />

        <StatCard
          title="Signed Forms"
          value={summary?.signedFormParticipants ?? 0}
          description="Participants with current signed forms"
          icon={FileCheck}
          variant="green"
        />

        <StatCard
          title="Missing Signed Forms"
          value={summary?.missingSignedFormParticipants ?? 0}
          description="Participants requiring forms"
          icon={FileWarning}
          variant="amber"
        />

        <StatCard
          title="Exemption Evidence"
          value={summary?.exemptionEvidenceParticipants ?? 0}
          description="Participants with supporting evidence"
          icon={Fingerprint}
          variant="purple"
        />
      </div>

      {summaryQuery.error && (
        <p className="text-sm text-destructive">
          Unable to load document summary: {summaryQuery.error.message}
        </p>
      )}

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
                  setStateFilter(event.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-md border bg-background px-3 text-sm"
              >
                <option value="all">All States</option>

                {NIGERIAN_STATES.map((state) => (
                  <option
                    key={state.code}
                    value={state.code}
                  >
                    {state.name}
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label="Filter documents"
              value={documentFilter}
              onChange={(event) => {
                setDocumentFilter(
                  event.target.value as DocumentManagementFilter
                );
                setPage(1);
              }}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              <option value="all">All Participants</option>
              <option value="uploaded">Signed Form Uploaded</option>
              <option value="missing">Missing Signed Form</option>
              <option value="exemption">With Exemption Evidence</option>
            </select>
          </div>

          {participantsQuery.error && (
            <p className="text-sm text-destructive">
              Unable to load participants: {participantsQuery.error.message}
            </p>
          )}

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Participant</TableHead>
                  <TableHead>School</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Signed Form</TableHead>
                  <TableHead>Exemption Evidence</TableHead>
                  <TableHead>Verification</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {participantsQuery.isLoading && !participants.length && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="h-24 text-center text-muted-foreground"
                    >
                      <Loader2 className="mr-2 inline size-4 animate-spin" />
                      Loading participants...
                    </TableCell>
                  </TableRow>
                )}

                {participants.map((participant) => {
                  const hasForm =
                    Boolean(participant.signedFormDocumentId);

                  const hasEvidence =
                    participant.exemptionEvidenceCount > 0;

                  return (
                    <TableRow key={participant.id}>
                      <TableCell>
                        <p className="font-medium">
                          {getDocumentParticipantName(participant)}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {participant.registrationId}
                        </p>
                      </TableCell>

                      <TableCell>
                        {participant.schoolName}
                      </TableCell>

                      <TableCell>
                        {participant.stateName}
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
                          {hasForm ? "Uploaded" : "Missing"}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <Badge variant="outline">
                          {hasEvidence
                            ? `${participant.exemptionEvidenceCount} file(s)`
                            : "Not Uploaded"}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <ParticipantStatus
                          status={participant.verificationStatus}
                        />
                      </TableCell>

                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedId(participant.id)}
                        >
                          <FolderOpen className="mr-2 size-4" />
                          Manage
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}

                {!participants.length &&
                  !participantsQuery.isLoading &&
                  !participantsQuery.error && (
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
              {total} participants
            </p>

            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="outline"
                aria-label="Previous page"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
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
                disabled={currentPage === totalPages}
                onClick={() => setPage(currentPage + 1)}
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
