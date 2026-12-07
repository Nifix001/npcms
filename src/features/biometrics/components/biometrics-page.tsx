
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
import { useNPCMSStore } from "@/stores/npcms-store";

import {
  NIGERIAN_STATES,
  getStateName,
} from "@/constants/states";

import {
  useParticipants,
} from "@/features/participants/hooks/use-participants";

import {
  getParticipantName,
} from "@/features/participants/types/participant.types";

import {
  StatCard,
} from "@/features/dashboard/components/stat-card";

import {
  getBiometricStatus,
  BIOMETRIC_STATUS_LABELS,
} from "../types/biometric.types";

const PAGE_SIZE = 10;

export function BiometricsPage() {
  const { isNationalAdmin } = useAdmin();

  const participants = useParticipants();

  const enrollments = useNPCMSStore(
    (state) => state.biometricEnrollments
  );

  const exemptions = useNPCMSStore(
    (state) => state.biometricExemptions
  );

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [page, setPage] = useState(1);

  const rows = participants.map((participant) => {
    const enrollment = enrollments.find(
      (item) =>
        item.participantId === participant.id
    );

    const exemption = exemptions.find(
      (item) =>
        item.participantId === participant.id
    );

    return {
      participant,
      enrollment,
      status: getBiometricStatus(
        enrollment,
        exemption
      ),
    };
  });

  const cards = [
    {
      title: "Fully Enrolled",
      status: "ENROLLED",
      icon: Fingerprint,
      variant: "green" as const,
    },
    {
      title: "Partially Enrolled",
      status: "PARTIALLY_ENROLLED",
      icon: ScanLine,
      variant: "amber" as const,
    },
    {
      title: "Not Enrolled",
      status: "NOT_ENROLLED",
      icon: UserRound,
      variant: "blue" as const,
    },
    {
      title: "Exempted",
      status: "EXEMPTED",
      icon: FileCheck,
      variant: "purple" as const,
    },
    {
      title: "Pending Exemptions",
      status: "EXEMPTION_PENDING",
      icon: Clock,
      variant: "amber" as const,
    },
  ];

  const filtered = rows.filter((row) => {
    const p = row.participant;

    return (
      `${getParticipantName(p)} ${p.registrationId}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (status === "all" || row.status === status) &&
      (!isNationalAdmin ||
        stateFilter === "all" ||
        p.stateId === stateFilter)
    );
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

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
        Development simulation mode. No real fingerprint
        data is being collected.
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        {cards.map((item) => (
          <StatCard
            key={item.status}
            title={item.title}
            value={
              rows.filter(
                (row) => row.status === item.status
              ).length
            }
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
                onChange={(e) => {
                  setSearch(e.target.value);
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
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="all">
                    All States & FCT
                  </SelectItem>

                  {NIGERIAN_STATES.map((state) => (
                    <SelectItem
                      key={state.code}
                      value={state.code}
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
                setStatus(value ?? "all");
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

                {Object.entries(
                  BIOMETRIC_STATUS_LABELS
                ).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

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
                {visible.map((row) => (
                  <TableRow key={row.participant.id}>
                    <TableCell>
                      <p className="font-medium">
                        {getParticipantName(row.participant)}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {row.participant.registrationId}
                      </p>
                    </TableCell>

                    {isNationalAdmin && (
                      <TableCell>
                        {getStateName(row.participant.stateId)}
                      </TableCell>
                    )}

                    <TableCell>
                      {row.enrollment?.leftThumb ? (
                        <CheckCircle2 className="size-5 text-emerald-600" />
                      ) : (
                        <Circle className="size-5 text-muted-foreground" />
                      )}
                    </TableCell>

                    <TableCell>
                      {row.enrollment?.rightThumb ? (
                        <CheckCircle2 className="size-5 text-emerald-600" />
                      ) : (
                        <Circle className="size-5 text-muted-foreground" />
                      )}
                    </TableCell>

                    <TableCell>
                      <Badge variant="outline">
                        {BIOMETRIC_STATUS_LABELS[row.status]}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <Link
                        href={`/biometrics/${row.participant.id}`}
                        className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-3 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                      >
                        Manage
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}

                {!visible.length && (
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
              {filtered.length} matching records
            </p>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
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
                variant="outline"
                size="icon"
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
    </div>
  );
}
