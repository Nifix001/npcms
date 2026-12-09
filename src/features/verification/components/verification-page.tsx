"use client";

import { useState } from "react";
import Link from "next/link";

import {
  Clock,
  ShieldCheck,
  ShieldX,
  FilePenLine,
  Search,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useAdmin } from "@/providers/admin-provider";

import {
  useCurrentEdition,
  useParticipantsQuery,
} from "@/features/participants/hooks/use-participant-queries";

import type {
  ParticipantFilters,
} from "@/features/participants/types/participant-database.types";

import {
  useStates,
} from "@/features/states/hooks/use-states";

import {
  ParticipantStatus,
} from "@/features/participants/components/participant-status";

import {
  StatCard,
} from "@/features/dashboard/components/stat-card";

import {
  BIOMETRIC_STATUS_LABELS,
} from "@/features/biometrics/types/biometric.types";

import {
  useVerificationQueueSummary,
} from "../hooks/use-verification-queue-summary";

const PAGE_SIZE = 10;

const STATS = [
  {
    title: "Pending Verification",
    key: "pending",
    status: "PENDING",
    icon: Clock,
    variant: "amber" as const,
  },
  {
    title: "Verified Participants",
    key: "verified",
    status: "VERIFIED",
    icon: ShieldCheck,
    variant: "green" as const,
  },
  {
    title: "Correction Required",
    key: "correctionRequired",
    status: "CORRECTION_REQUIRED",
    icon: FilePenLine,
    variant: "blue" as const,
  },
  {
    title: "Rejected Participants",
    key: "rejected",
    status: "REJECTED",
    icon: ShieldX,
    variant: "red" as const,
  },
] as const;

export function VerificationPage() {
  const { admin } = useAdmin();

  const isNationalAdmin = admin.role === "NATIONAL_ADMIN";
  const isNationwideAdmin =
    admin.role === "SUPER_ADMIN" ||
    isNationalAdmin;

  const [search, setSearch] = useState("");
  const [status, setStatus] =
    useState<ParticipantFilters["verificationStatus"]>("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [page, setPage] = useState(1);

  const editionQuery = useCurrentEdition();
  const statesQuery = useStates();

  const editionId = editionQuery.data?.id ?? "";

  const effectiveStateId = isNationwideAdmin
    ? stateFilter
    : admin.stateUuid ?? "";

  const participantFilters: ParticipantFilters = {
    editionId,
    stateId: effectiveStateId,
    schoolId: "all",
    verificationStatus: status,
    biometricStatus: "all",
    search: search.trim(),
    page,
    pageSize: PAGE_SIZE,
  };

  const participantsQuery =
    useParticipantsQuery(participantFilters);

  const summaryQuery = useVerificationQueueSummary(
    editionId,
    effectiveStateId
  );

  const participants = participantsQuery.data?.data ?? [];
  const total = participantsQuery.data?.total ?? 0;
  const totalPages = Math.max(
    1,
    participantsQuery.data?.totalPages ?? 1
  );
  const currentPage = Math.min(page, totalPages);
  const summary = summaryQuery.data;

  function resetPageAndSetSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function setVerificationStatus(
    value: string | null
  ) {
    if (
      value === "all" ||
      value === "PENDING" ||
      value === "VERIFIED" ||
      value === "REJECTED" ||
      value === "CORRECTION_REQUIRED"
    ) {
      setStatus(value);
      setPage(1);
    }
  }

  function resetFilters() {
    setSearch("");
    setStatus("all");
    setStateFilter("all");
    setPage(1);
  }

  if (editionQuery.isLoading) {
    return (
      <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
        Loading active championship edition...
      </div>
    );
  }

  if (editionQuery.error || !editionId) {
    return (
      <div className="rounded-xl border bg-card p-10 text-center">
        <h2 className="font-semibold">
          Verification queue unavailable
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {editionQuery.error instanceof Error
            ? editionQuery.error.message
            : "No active championship edition was found."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Verification
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            {isNationalAdmin
              ? "Monitor nationwide participant verification."
              : isNationwideAdmin
                ? "Review participant eligibility nationwide."
                : `Review participant eligibility in ${admin.stateName}.`}
          </p>
        </div>

        <Badge variant="outline">
          {isNationalAdmin
            ? "National Oversight"
            : isNationwideAdmin
              ? "Super Administrator"
              : "State Verification"}
        </Badge>
      </div>

      {isNationalAdmin && (
        <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4 text-sm">
          National administrators can monitor verification
          but cannot approve, reject or override state decisions.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map((item) => (
          <StatCard
            key={item.key}
            title={item.title}
            value={summary?.[item.key] ?? 0}
            description="Participant verification records"
            icon={item.icon}
            variant={item.variant}
          />
        ))}
      </div>

      {summaryQuery.error && (
        <div className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">
          Unable to load verification summary.
        </div>
      )}

      <Card className="shadow-none">
        <CardContent className="space-y-5 p-5">
          <div>
            <h2 className="text-lg font-semibold">
              Verification Queue
            </h2>

            <p className="text-sm text-muted-foreground">
              Review and monitor participant registration.
            </p>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                className="pl-9"
                placeholder="Search participant or school..."
                value={search}
                onChange={(event) =>
                  resetPageAndSetSearch(event.target.value)
                }
              />
            </div>

            {isNationwideAdmin && (
              <Select
                value={stateFilter}
                onValueChange={(value) => {
                  if (value !== null) {
                    setStateFilter(value);
                    setPage(1);
                  }
                }}
              >
                <SelectTrigger className="w-full lg:w-52">
                  <SelectValue placeholder="Select state" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="all">
                    All States & FCT
                  </SelectItem>

                  {(statesQuery.data ?? []).map((state) => (
                    <SelectItem
                      key={state.id}
                      value={state.id}
                    >
                      {state.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Select
              value={status}
              onValueChange={setVerificationStatus}
            >
              <SelectTrigger className="w-full lg:w-48">
                <SelectValue placeholder="Verification status" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">
                  All Statuses
                </SelectItem>

                {STATS.map((item) => (
                  <SelectItem
                    key={item.status}
                    value={item.status}
                  >
                    {item.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="ghost"
              onClick={resetFilters}
            >
              Reset
            </Button>
          </div>

          {participantsQuery.error && (
            <div className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">
              {participantsQuery.error instanceof Error
                ? participantsQuery.error.message
                : "Unable to load participants."}
            </div>
          )}

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Participant</TableHead>
                  <TableHead>School</TableHead>

                  {isNationwideAdmin && (
                    <TableHead>State</TableHead>
                  )}

                  <TableHead>Biometrics</TableHead>
                  <TableHead>Verification</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {participantsQuery.isLoading &&
                  participants.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={isNationwideAdmin ? 6 : 5}
                        className="h-32 text-center text-muted-foreground"
                      >
                        Loading verification queue...
                      </TableCell>
                    </TableRow>
                  )}

                {participants.map((participant) => {
                  const participantName = [
                    participant.surname,
                    participant.first_name,
                    participant.other_names,
                  ].filter(Boolean).join(" ");

                  return (
                    <TableRow key={participant.id}>
                      <TableCell>
                        <p className="font-medium">
                          {participantName}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {participant.registration_id}
                        </p>
                      </TableCell>

                      <TableCell>
                        {participant.schools?.name ?? "—"}
                      </TableCell>

                      {isNationwideAdmin && (
                        <TableCell>
                          {participant.states?.name ?? "—"}
                        </TableCell>
                      )}

                      <TableCell>
                        <Badge variant="outline">
                          {BIOMETRIC_STATUS_LABELS[
                            participant.biometric_status
                          ] ?? "Not Enrolled"}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <ParticipantStatus
                          status={participant.verification_status}
                        />
                      </TableCell>

                      <TableCell>
                        <Link
                          href={`/verification/${participant.id}`}
                          className="inline-flex h-8 items-center justify-center rounded-md border border-input bg-background px-3 text-xs font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                        >
                          {isNationalAdmin ? "View" : "Review"}
                          <ArrowUpRight className="ml-2 size-3" />
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}

                {!participantsQuery.isLoading &&
                  !participantsQuery.error &&
                  participants.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={isNationwideAdmin ? 6 : 5}
                        className="h-32 text-center text-muted-foreground"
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
              {total} matching participants
            </p>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label="Previous page"
                disabled={
                  currentPage === 1 ||
                  participantsQuery.isFetching
                }
                onClick={() =>
                  setPage((previous) => Math.max(1, previous - 1))
                }
              >
                <ChevronLeft className="size-4" />
              </Button>

              <span className="text-sm">
                {currentPage} / {totalPages}
              </span>

              <Button
                variant="outline"
                size="icon"
                aria-label="Next page"
                disabled={
                  currentPage === totalPages ||
                  participantsQuery.isFetching
                }
                onClick={() =>
                  setPage((previous) =>
                    Math.min(totalPages, previous + 1)
                  )
                }
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
