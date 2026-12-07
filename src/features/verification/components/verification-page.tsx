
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
  ParticipantStatus,
} from "@/features/participants/components/participant-status";

import {
  StatCard,
} from "@/features/dashboard/components/stat-card";

import {
  BIOMETRIC_STATUS_LABELS,
} from "@/features/biometrics/types/biometric.types";

const PAGE_SIZE = 10;

export function VerificationPage() {
  const { isNationalAdmin, admin } = useAdmin();

  const participants = useParticipants();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [page, setPage] = useState(1);

  const stats = [
    {
      title: "Pending Verification",
      status: "PENDING",
      icon: Clock,
      variant: "amber" as const,
    },
    {
      title: "Verified Participants",
      status: "VERIFIED",
      icon: ShieldCheck,
      variant: "green" as const,
    },
    {
      title: "Correction Required",
      status: "CORRECTION_REQUIRED",
      icon: FilePenLine,
      variant: "blue" as const,
    },
    {
      title: "Rejected Participants",
      status: "REJECTED",
      icon: ShieldX,
      variant: "red" as const,
    },
  ];

  const filtered = participants.filter((p) => {
    const text = [
      getParticipantName(p),
      p.registrationId,
      p.schoolName,
    ].join(" ").toLowerCase();

    return (
      text.includes(search.toLowerCase()) &&
      (status === "all" ||
        p.verificationStatus === status) &&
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Verification
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            {isNationalAdmin
              ? "Monitor nationwide participant verification."
              : `Review participant eligibility in ${admin.stateName}.`}
          </p>
        </div>

        <Badge variant="outline">
          {isNationalAdmin
            ? "National Oversight"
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
        {stats.map((item) => (
          <StatCard
            key={item.status}
            title={item.title}
            value={
              participants.filter(
                (p) => p.verificationStatus === item.status
              ).length
            }
            description="Participant verification records"
            icon={item.icon}
            variant={item.variant}
          />
        ))}
      </div>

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
                  if (value !== null) setStateFilter(value);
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
                if (value !== null) setStatus(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full lg:w-48">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">
                  All Statuses
                </SelectItem>

                {stats.map((item) => (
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
              onClick={() => {
                setSearch("");
                setStatus("all");
                setStateFilter("all");
                setPage(1);
              }}
            >
              Reset
            </Button>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Participant</TableHead>
                  <TableHead>School</TableHead>

                  {isNationalAdmin && (
                    <TableHead>State</TableHead>
                  )}

                  <TableHead>Biometrics</TableHead>
                  <TableHead>Verification</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {visible.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <p className="font-medium">
                        {getParticipantName(p)}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {p.registrationId}
                      </p>
                    </TableCell>

                    <TableCell>{p.schoolName}</TableCell>

                    {isNationalAdmin && (
                      <TableCell>
                        {getStateName(p.stateId)}
                      </TableCell>
                    )}

                    <TableCell>
                      <Badge variant="outline">
                        {BIOMETRIC_STATUS_LABELS[
                          p.biometricStatus
                        ] ?? "Not Enrolled"}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <ParticipantStatus
                        status={p.verificationStatus}
                      />
                    </TableCell>

                    <TableCell>
                      <Link
                        href={`/verification/${p.id}`}
                        className="inline-flex h-8 items-center justify-center rounded-md border border-input bg-background px-3 text-xs font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                      >
                        {isNationalAdmin ? "View" : "Review"}
                        <ArrowUpRight className="ml-2 size-3" />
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
              {filtered.length} matching participants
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
