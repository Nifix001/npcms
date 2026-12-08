
"use client";

import { useState } from "react";
import Link from "next/link";

import {
  Users,
  ShieldCheck,
  Clock,
  CircleX,
  Plus,
  Search,
  Download,
  FileSpreadsheet,
  MoreHorizontal,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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

import { useAdmin } from "@/providers/admin-provider";
import { StatCard } from "@/features/dashboard/components/stat-card";

import { ParticipantStatus } from "./participant-status";
import { useStates } from "@/features/states/hooks/use-states";

import {
  usePermissions,
} from "@/features/authorization/hooks/use-permissions";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";
import { useCurrentEdition, useParticipantsQuery, useParticipantMutations } from "../hooks/use-participant-queries";
import { useDebounce } from "@/hooks/use-debounce";
import { ParticipantFilters } from "../types/participant-database.types";

const PAGE_SIZE = 10;

export function ParticipantsPage() {
  const { admin, isNationalAdmin, isStateAdmin } = useAdmin();

  const { can, canAccessState } = usePermissions();

  const { data: states = [] } = useStates();
  const { data: edition } = useCurrentEdition();

  const { archiveParticipant } = useParticipantMutations();

  const [search, setSearch] = useState("");
  const [status, setStatus] =
    useState<ParticipantFilters["verificationStatus"]>("all");

  const [stateFilter, setStateFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [biometricStatus] =
    useState<ParticipantFilters["biometricStatus"]>("all");

  const [deleteTarget, setDeleteTarget] =
    useState<ParticipantRow | null>(null);

  const debouncedSearch = useDebounce(search);

  // The UI uses state codes, while Supabase uses UUIDs.
  const selectedStateUuid = isStateAdmin
    ? admin.stateUuid ?? ""
    : stateFilter === "all"
      ? "all"
      : states.find(
          (state) => state.code === stateFilter
        )?.id ?? "";

  const {
    data,
  } = useParticipantsQuery({
    editionId: edition?.id ?? "",
    stateId: selectedStateUuid,
    schoolId: "all",
    verificationStatus: status,
    biometricStatus,
    search: debouncedSearch,
    page,
    pageSize: PAGE_SIZE,
  });

  const participants = data?.data ?? [];
  const totalParticipants = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const start = (page - 1) * PAGE_SIZE;

  type ParticipantRow = NonNullable<
    typeof data
  >["data"][number];

  function rowName(row: ParticipantRow) {
    return [
      row.surname,
      row.first_name,
      row.other_names,
    ]
      .filter(Boolean)
      .join(" ");
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  // Base UI permits null when the selection is cleared.
  function handleStateChange(value: string | null) {
    setStateFilter(value ?? "all");
    setPage(1);
  }

  function handleVerificationChange(
    value: string | null
  ) {
    setStatus(
      (value ?? "all") as ParticipantFilters["verificationStatus"]
    );
    setPage(1);
  }

  function handleReset() {
    setSearch("");
    setStatus("all");
    setStateFilter("all");
    setPage(1);
  }

  async function handleArchive() {
    if (!deleteTarget) return;

    try {
      await archiveParticipant.mutateAsync(
        deleteTarget.id
      );

      toast.success(
        "Participant archived successfully."
      );

      setDeleteTarget(null);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to archive participant."
      );
    }
  }

  const stats = [
    {
      title: "Total Participants",
      value: totalParticipants,
      description: "Active participant registrations",
      icon: Users,
      variant: "blue" as const,
    },
    {
      title: "Verified",
      value: participants.filter(
        (p) => p.verification_status === "VERIFIED"
      ).length,
      description: "On this page",
      icon: ShieldCheck,
      variant: "green" as const,
    },
    {
      title: "Pending",
      value: participants.filter(
        (p) => p.verification_status === "PENDING"
      ).length,
      description: "On this page",
      icon: Clock,
      variant: "amber" as const,
    },
    {
      title: "Rejected",
      value: participants.filter(
        (p) => p.verification_status === "REJECTED"
      ).length,
      description: "On this page",
      icon: CircleX,
      variant: "red" as const,
    },
  ];


  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Participants
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Manage participant registrations for{" "}
            {isNationalAdmin
              ? "all states and FCT"
              : admin.stateName}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/exports"
            className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <Download className="mr-2 size-4" />
            Export
          </Link>

          <Link
            href="/bulk-upload"
            className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <FileSpreadsheet className="mr-2 size-4" />
            Bulk Upload
          </Link>

          {can(PERMISSIONS.PARTICIPANTS_CREATE) && (
            <Link
              href="/participants/new"
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <Plus className="mr-2 size-4" />
              Add Participant
            </Link>
          )}
        </div>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => (
          <StatCard
            key={stat.title}
            {...stat}
            index={index}
          />
        ))}
      </div>

      {/* Participant directory */}
      <Card className="shadow-none">
        <CardContent className="space-y-5 p-5">

          <div>
            <h2 className="text-lg font-semibold">
              Participant Directory
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Search and manage registered school athletes.
            </p>
          </div>

          {/* Filters */}
          <div className="flex flex-col gap-3 lg:flex-row">

            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={search}
                placeholder="Search name, school or registration ID..."
                className="pl-9"
                // onChange={(event) => {
                //   setSearch(event.target.value);
                //   setPage(1);
                // }}
                onChange={(event) =>
                  handleSearchChange(event.target.value)
                }
              />
            </div>

            {isNationalAdmin && (
                <Select
                  value={stateFilter}
                  onValueChange={handleStateChange}
                >
                  <SelectTrigger className="w-full lg:w-47.5">
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="all">
                      All States & FCT
                    </SelectItem>

                    {states.map((state) => (
                      <SelectItem
                        key={state.id}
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
              onValueChange={handleVerificationChange}
            >
              <SelectTrigger className="w-full lg:w-45">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">
                  All Statuses
                </SelectItem>

                <SelectItem value="VERIFIED">
                  Verified
                </SelectItem>

                <SelectItem value="PENDING">
                  Pending
                </SelectItem>

                <SelectItem value="REJECTED">
                  Rejected
                </SelectItem>

                <SelectItem value="CORRECTION_REQUIRED">
                  Correction Required
                </SelectItem>
              </SelectContent>
            </Select>

            {/* <Button
              variant="ghost"
              onClick={() => {
                setSearch("");
                setStatus("all");
                setStateFilter("all");
                setPage(1);
              }}
            >
              Reset
            </Button> */}
            <Button
              variant="ghost"
              onClick={handleReset}
            >
              Reset
            </Button>
          </div>

          {/* Table */}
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

                  <TableHead className="text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {participants.map((participant) => {
                   const canEdit =
                    can(PERMISSIONS.PARTICIPANTS_UPDATE) &&
                    canAccessState(participant.state_id);

                  const canArchive =
                    can(PERMISSIONS.PARTICIPANTS_ARCHIVE) &&
                    canAccessState(participant.state_id);

                    const fullName = [
                      participant.surname,
                      participant.first_name,
                      participant.other_names,
                      ]
                      .filter(Boolean)
                      .join(" ");
                
                return (
                  <TableRow key={participant.id}>

                    <TableCell>
                      <Link
                        href={`/participants/${participant.id}`}
                        className="flex min-w-55 items-center gap-3"
                      >
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                          {participant.first_name[0]}
                          {participant.surname[0]}
                        </div>

                        <div>
                          <p className="font-medium hover:text-primary">
                            {/* {rowName(participant)} */}
                            {fullName}
                          </p>

                          <p className="mt-1 text-xs text-muted-foreground">
                            {participant.registration_id}
                          </p>
                        </div>
                      </Link>
                    </TableCell>

                    <TableCell className="min-w-40">
                      {/* {participant.schools?.name ?? "—"} */}
                      {participant.schools?.name ?? "Unavailable"}
                    </TableCell>

                    {isNationalAdmin && (
                      <TableCell>
                        {participant.states?.name ?? "Unavailable"}
                      </TableCell>
                    )}

                    <TableCell className="text-xs">
                      {participant.biometric_status.replaceAll("_", " ")}
                    </TableCell>

                    <TableCell>
                      <ParticipantStatus
                        status={participant.verification_status}
                      />
                    </TableCell>

                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={<Button
                            variant="ghost"
                            size="icon"
                            aria-label="Participant actions"
                          />}
                        >
                          <MoreHorizontal className="size-4" />
                        </DropdownMenuTrigger>

                        <DropdownMenuContent align="end">
                          <DropdownMenuItem>
                            <Link
                              href={`/participants/${participant.id}`}
                              className="flex items-center"
                            >
                              <Eye className="mr-2 size-4" />
                              View Details
                            </Link>
                          </DropdownMenuItem>

                          {/* <DropdownMenuItem>
                            <Link
                              href={`/participants/${participant.id}/edit`}
                              className="flex items-center"
                            >
                              <Pencil className="mr-2 size-4" />
                              Edit Participant
                            </Link>
                          </DropdownMenuItem> */}

                           {canEdit && (
                              <DropdownMenuItem>
                                <Link
                                  href={`/participants/${participant.id}/edit`}
                                  className="flex items-center"
                                >
                                  <Pencil className="mr-2 size-4" />
                                  Edit Participant
                                </Link>
                              </DropdownMenuItem>
                            )}

                        {/* 
                          <DropdownMenuItem
                            className="text-destructive"
                            onSelect={() =>
                              setDeleteTarget(participant)
                            }
                          >
                            <Trash2 className="mr-2 size-4" />
                            Delete Participant
                          </DropdownMenuItem> */}
                           {canArchive && (
                              <DropdownMenuItem
                                className="text-destructive"
                                onSelect={() => setDeleteTarget(participant)}
                              >
                                <Trash2 className="mr-2 size-4" />
                                Delete Participant
                              </DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )})}

                {!participants.length && (
                  <TableRow>
                    <TableCell
                      colSpan={isNationalAdmin ? 6 : 5}
                      className="h-40 text-center"
                    >
                      <Users className="mx-auto mb-3 size-8 text-muted-foreground" />

                      <p className="font-medium">
                        No participants found
                      </p>

                      <p className="mt-1 text-sm text-muted-foreground">
                        Try changing your search or filters.
                      </p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Showing {totalParticipants ? start + 1 : 0}
              {"–"}
              {Math.min(start + participants.length, totalParticipants)}
              {" of "}
              {totalParticipants} participants
            </p>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft className="size-4" />
              </Button>

              <span className="text-sm">
                {page} / {totalPages}
              </span>

              <Button
                variant="outline"
                size="icon"
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Delete confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogDescription>
              This will archive{" "}
              {deleteTarget
                ? rowName(deleteTarget)
                : "this participant"}.
              The record will be retained for authorized historical
              review and will no longer appear in the active directory.
            </AlertDialogDescription>

            <AlertDialogDescription>
              This will remove{" "}
              {deleteTarget
                ? rowName(deleteTarget)
                : "this participant"}{" "}
              from the active participant directory.
              The record will be retained for audit purposes.
            </AlertDialogDescription>
          </AlertDialogHeader>

          
        {/* Archive confirmation */}
        <AlertDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open && !archiveParticipant.isPending) {
              setDeleteTarget(null);
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Archive participant?
              </AlertDialogTitle>

              <AlertDialogDescription>
                This will archive{" "}
                {deleteTarget
                  ? rowName(deleteTarget)
                  : "this participant"}.
                The record will be retained for authorized historical
                review and will no longer appear in the active directory.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <AlertDialogFooter>
              <AlertDialogCancel
                disabled={archiveParticipant.isPending}
              >
                Cancel
              </AlertDialogCancel>

              <AlertDialogAction
                onClick={(event) => {
                  event.preventDefault();
                  void handleArchive();
                }}
                disabled={archiveParticipant.isPending}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                {archiveParticipant.isPending
                  ? "Archiving..."
                  : "Archive Participant"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
