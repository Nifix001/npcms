"use client";

import { useState } from "react";
import Link from "next/link";

import {
  Fingerprint,
  ScanLine,
  UserRound,
  FileCheck,
  Clock,
  Search,
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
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
import { useStates } from "@/features/states/hooks/use-states";
import {
  useBiometricCaptureIndicators,
  useBiometricQueueSummary,
} from "../hooks/use-biometric-queries";

import {
  BIOMETRIC_STATUS_LABELS,
  type BiometricStatus,
} from "../types/biometric.types";

import { StatCard } from "@/features/dashboard/components/stat-card";

const PAGE_SIZE = 10;

const cards = [
  {
    title: "Fully Enrolled",
    status: "ENROLLED" as const,
    icon: Fingerprint,
    variant: "green" as const,
  },
  {
    title: "Partially Enrolled",
    status: "PARTIALLY_ENROLLED" as const,
    icon: ScanLine,
    variant: "amber" as const,
  },
  {
    title: "Not Enrolled",
    status: "NOT_ENROLLED" as const,
    icon: UserRound,
    variant: "blue" as const,
  },
  {
    title: "Exempted",
    status: "EXEMPTED" as const,
    icon: FileCheck,
    variant: "purple" as const,
  },
  {
    title: "Pending Exemptions",
    status: "EXEMPTION_PENDING" as const,
    icon: Clock,
    variant: "amber" as const,
  },
];

export function BiometricsPage() {
  const { admin, isNationalAdmin, isStateAdmin } = useAdmin();

  const editionQuery = useCurrentEdition();
  const statesQuery = useStates();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<BiometricStatus | "all">("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [page, setPage] = useState(1);

  const editionId = editionQuery.data?.id ?? "";
  const stateId = isStateAdmin
    ? admin.stateUuid ?? ""
    : stateFilter;

  const participantFilters = {
    editionId,
    stateId,
    schoolId: "all",
    verificationStatus: "all" as const,
    biometricStatus: status,
    search,
    page,
    pageSize: PAGE_SIZE,
  };

  const participantsQuery = useParticipantsQuery(participantFilters);
  const participants = participantsQuery.data?.data ?? [];

  const participantIds = participants.map(
    (participant) => participant.id
  );

  const indicatorsQuery =
    useBiometricCaptureIndicators(participantIds);

  const summaryQuery = useBiometricQueueSummary(
    editionId,
    stateId
  );

  const summary = summaryQuery.data;

  const indicatorMap = new Map(
    (indicatorsQuery.data ?? []).map((indicator) => [
      `${indicator.participantId}:${indicator.position}`,
      indicator,
    ])
  );

  const total = participantsQuery.data?.total ?? 0;
  const totalPages = Math.max(
    1,
    participantsQuery.data?.totalPages ?? 1
  );

  const loading =
    editionQuery.isLoading ||
    statesQuery.isLoading ||
    participantsQuery.isLoading ||
    indicatorsQuery.isLoading ||
    summaryQuery.isLoading;

  const failed =
    editionQuery.isError ||
    statesQuery.isError ||
    participantsQuery.isError ||
    indicatorsQuery.isError ||
    summaryQuery.isError;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Biometrics
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Manage fingerprint enrolment and biometric exemptions.
        </p>
      </div>

      <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4 text-sm">
        Development simulation mode. No real fingerprint data is being collected.
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        {cards.map((item) => (
          <StatCard
            key={item.status}
            title={item.title}
            value={summary?.[item.status] ?? 0}
            description="Biometric enrolment records"
            icon={item.icon}
            variant={item.variant}
          />
        ))}
      </div>

      <Card className="shadow-none">
        <CardContent className="space-y-5 p-5">
          <h2 className="text-lg font-semibold">
            Biometric Directory
          </h2>

          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                className="pl-9"
                value={search}
                placeholder="Search participants..."
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </div>

            {isNationalAdmin && (
              <Select
                value={stateFilter}
                onValueChange={(value) => {
                  setStateFilter(value ?? "all");
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full lg:w-48">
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
              onValueChange={(value) => {
                setStatus(
                  (value ?? "all") as BiometricStatus | "all"
                );
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full lg:w-52">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">
                  All Biometric Statuses
                </SelectItem>

                {Object.entries(BIOMETRIC_STATUS_LABELS).map(
                  ([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  )
                )}
              </SelectContent>
            </Select>
          </div>

          {loading && (
            <div className="rounded-lg border p-10 text-center text-sm text-muted-foreground">
              Loading biometric records...
            </div>
          )}

          {failed && !loading && (
            <div className="space-y-3 rounded-lg border p-8 text-center">
              <p className="text-sm text-destructive">
                Unable to load all biometric directory data.
              </p>

              <Button
                variant="outline"
                onClick={() => {
                  void editionQuery.refetch();
                  void statesQuery.refetch();
                  void participantsQuery.refetch();
                  void indicatorsQuery.refetch();
                  void summaryQuery.refetch();
                }}
              >
                Retry
              </Button>
            </div>
          )}

          {!loading && !failed && (
            <>
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Participant</TableHead>

                      {isNationalAdmin && (
                        <TableHead>State</TableHead>
                      )}

                      <TableHead>Left Thumb</TableHead>
                      <TableHead>Right Thumb</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {participants.map((participant) => {
                      const left = indicatorMap.get(
                        `${participant.id}:LEFT`
                      );

                      const right = indicatorMap.get(
                        `${participant.id}:RIGHT`
                      );

                      const participantName = [
                        participant.surname,
                        participant.first_name,
                        participant.other_names,
                      ]
                        .filter(Boolean)
                        .join(" ");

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

                          {isNationalAdmin && (
                            <TableCell>
                              {(statesQuery.data ?? []).find(
                                (state) =>
                                  state.id === participant.state_id
                              )?.name ?? "—"}
                            </TableCell>
                          )}

                          <TableCell>
                            {left?.captureStatus === "CAPTURED" ? (
                              <CheckCircle2 className="size-5 text-emerald-600" />
                            ) : (
                              <Circle className="size-5 text-muted-foreground" />
                            )}
                          </TableCell>

                          <TableCell>
                            {right?.captureStatus === "CAPTURED" ? (
                              <CheckCircle2 className="size-5 text-emerald-600" />
                            ) : (
                              <Circle className="size-5 text-muted-foreground" />
                            )}
                          </TableCell>

                          <TableCell>
                            <Badge variant="outline">
                              {BIOMETRIC_STATUS_LABELS[
                                participant.biometric_status
                              ]}
                            </Badge>
                          </TableCell>

                          <TableCell>
                            <Link
                              href={`/biometrics/${participant.id}`}
                              className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-3 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                            >
                              Manage
                            </Link>
                          </TableCell>
                        </TableRow>
                      );
                    })}

                    {!participants.length && (
                      <TableRow>
                        <TableCell
                          colSpan={isNationalAdmin ? 6 : 5}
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
                  {total} matching records
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Previous page"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    <ChevronLeft className="size-4" />
                  </Button>

                  <span className="text-sm">
                    {page} / {totalPages}
                  </span>

                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Next page"
                    disabled={page >= totalPages}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
