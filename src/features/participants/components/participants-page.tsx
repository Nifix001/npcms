
"use client";

import { useMemo, useState } from "react";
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
import { useNPCMSStore } from "@/stores/npcms-store";

import {
  NIGERIAN_STATES,
  getStateName,
} from "@/constants/states";

import { StatCard } from "@/features/dashboard/components/stat-card";

import { useParticipants } from "../hooks/use-participants";
import { ParticipantStatus } from "./participant-status";

import {
  getParticipantName,
  getBiometricStatus,
  type Participant,
} from "../types/participant.types";

import {
  usePermissions,
} from "@/features/authorization/hooks/use-permissions";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

const PAGE_SIZE = 10;

export function ParticipantsPage() {
  const { admin, isNationalAdmin } = useAdmin();

  const { can, canAccessState } = usePermissions();

  const participants = useParticipants();

  const deleteParticipant = useNPCMSStore(
    (state) => state.deleteParticipant
  );

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [page, setPage] = useState(1);


  const [deleteTarget, setDeleteTarget] =
    useState<Participant | null>(null);

  const filtered = useMemo(() => {
    return participants
      .filter((participant) => {
        const text = [
          getParticipantName(participant),
          participant.registrationId,
          participant.schoolName,
          getStateName(participant.stateId),
        ]
          .join(" ")
          .toLowerCase();

        return (
          text.includes(search.toLowerCase()) &&
          (
            status === "all" ||
            participant.verificationStatus === status
          ) &&
          (
            !isNationalAdmin ||
            stateFilter === "all" ||
            participant.stateId === stateFilter
          )
        );
      })
      .sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
  }, [
    participants,
    search,
    status,
    stateFilter,
    isNationalAdmin,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;

  const visibleParticipants = filtered.slice(
    start,
    start + PAGE_SIZE
  );

  function handleDelete() {
    if (!deleteTarget) return;

    try {
      deleteParticipant(deleteTarget.id, admin);
      toast.success("Participant deleted successfully.");
      setDeleteTarget(null);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to delete participant."
      );
    }
  }

  const stats = [
    {
      title: "Total Participants",
      value: participants.length,
      description: "Active participant registrations",
      icon: Users,
      variant: "blue" as const,
    },
    {
      title: "Verified",
      value: participants.filter(
        (p) => p.verificationStatus === "VERIFIED"
      ).length,
      description: "Approved participants",
      icon: ShieldCheck,
      variant: "green" as const,
    },
    {
      title: "Pending",
      value: participants.filter(
        (p) => p.verificationStatus === "PENDING"
      ).length,
      description: "Awaiting verification",
      icon: Clock,
      variant: "amber" as const,
    },
    {
      title: "Rejected",
      value: participants.filter(
        (p) => p.verificationStatus === "REJECTED"
      ).length,
      description: "Rejected applications",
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
                <SelectTrigger className="w-full lg:w-47.5">
                  <SelectValue placeholder="Select state" />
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
              <SelectTrigger className="w-full lg:w-45">
                <SelectValue />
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
                {visibleParticipants.map((participant) => {
                   const canEdit =
                    can(PERMISSIONS.PARTICIPANTS_UPDATE) &&
                    canAccessState(participant.stateId);

                  const canArchive =
                    can(PERMISSIONS.PARTICIPANTS_ARCHIVE) &&
                    canAccessState(participant.stateId);
                
                return (
                  <TableRow key={participant.id}>

                    <TableCell>
                      <Link
                        href={`/participants/${participant.id}`}
                        className="flex min-w-55 items-center gap-3"
                      >
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                          {participant.firstName[0]}
                          {participant.surname[0]}
                        </div>

                        <div>
                          <p className="font-medium hover:text-primary">
                            {getParticipantName(participant)}
                          </p>

                          <p className="mt-1 text-xs text-muted-foreground">
                            {participant.registrationId}
                          </p>
                        </div>
                      </Link>
                    </TableCell>

                    <TableCell className="min-w-40">
                      {participant.schoolName}
                    </TableCell>

                    {isNationalAdmin && (
                      <TableCell>
                        {getStateName(participant.stateId)}
                      </TableCell>
                    )}

                    <TableCell className="text-xs">
                      {getBiometricStatus(
                        participant.biometrics
                      ).replaceAll("_", " ")}
                    </TableCell>

                    <TableCell>
                      <ParticipantStatus
                        status={participant.verificationStatus}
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

                {!visibleParticipants.length && (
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
              Showing {filtered.length ? start + 1 : 0}
              {"–"}
              {Math.min(start + PAGE_SIZE, filtered.length)}
              {" of "}
              {filtered.length} participants
            </p>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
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
                disabled={currentPage === totalPages}
                onClick={() => setPage(currentPage + 1)}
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
            <AlertDialogTitle>
              Delete participant?
            </AlertDialogTitle>

            <AlertDialogDescription>
              This will remove{" "}
              {deleteTarget
                ? getParticipantName(deleteTarget)
                : "this participant"}{" "}
              from the active participant directory.
              The record will be retained for audit purposes.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>

            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete Participant
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
