
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import {
  School as SchoolIcon,
  Users,
  ShieldCheck,
  Plus,
  Search,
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

import {
  StatCard,
} from "@/features/dashboard/components/stat-card";

import {
  useParticipants,
} from "@/features/participants/hooks/use-participants";

// import { useSchools } from "../hooks/use-schools";
import type { School } from "../types/school.types";
import { useSchoolsQuery } from "../hooks/use-school-queries";
import { mapSchool } from "../services/school.mapper";


const PAGE_SIZE = 10;

export function SchoolsPage() {
  const { admin, isNationalAdmin } = useAdmin();

  // const schools = useSchools();


  const participants = useParticipants();

  const deleteSchool = useNPCMSStore(
    (state) => state.deleteSchool
  );

  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "PUBLIC" | "PRIVATE">("all");
  const [page, setPage] = useState(1);

   const { data } =
    useSchoolsQuery({
      stateId: stateFilter,
      schoolType: typeFilter,
      search,
      page,
      pageSize: 10,
    });

  const schools = useMemo(
    () => (data?.data ?? []).map(mapSchool),
    [data]
  );
  // const totalSchools = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const [deleteTarget, setDeleteTarget] =
    useState<School | null>(null);

  const schoolCounts = useMemo(() => {
    const counts = new Map<
      string,
      { total: number; verified: number }
    >();

    participants.forEach((participant) => {
      const current = counts.get(participant.schoolId) ?? {
        total: 0,
        verified: 0,
      };

      current.total += 1;

      if (participant.verificationStatus === "VERIFIED") {
        current.verified += 1;
      }

      counts.set(participant.schoolId, current);
    });

    return counts;
  }, [participants]);

  const filtered = schools
    .filter((school) => {
      const text = [
        school.name,
        school.schoolCode,
        school.lga,
        getStateName(school.stateId),
      ].join(" ").toLowerCase();

      return (
        text.includes(search.toLowerCase()) &&
        (
          !isNationalAdmin ||
          stateFilter === "all" ||
          school.stateId === stateFilter
        ) &&
        (
          typeFilter === "all" ||
          school.schoolType === typeFilter
        )
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  // const totalPages = Math.max(
  //   1,
  //   Math.ceil(filtered.length / PAGE_SIZE)
  // );

  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;

  const visibleSchools = filtered.slice(
    start,
    start + PAGE_SIZE
  );

  function handleDelete() {
    if (!deleteTarget) return;

    try {
      deleteSchool(deleteTarget.id, admin);

      toast.success("School archived successfully.");
      setDeleteTarget(null);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to archive school."
      );
    }
  }

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Schools
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Manage participating schools across{" "}
            {isNationalAdmin
              ? "all states and FCT"
              : admin.stateName}.
          </p>
        </div>

        <Link href="/schools/new">
          <Button>
            <Plus className="mr-2 size-4" />
            Add School
          </Button>
        </Link>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Registered Schools"
          value={schools.length}
          description="Active school registrations"
          icon={SchoolIcon}
          variant="green"
        />

        <StatCard
          title="Registered Participants"
          value={participants.length}
          description="Participants across registered schools"
          icon={Users}
          variant="blue"
        />

        <StatCard
          title="Verified Participants"
          value={
            participants.filter(
              (p) => p.verificationStatus === "VERIFIED"
            ).length
          }
          description="Approved participant registrations"
          icon={ShieldCheck}
          variant="green"
        />
      </div>

      <Card className="shadow-none">
        <CardContent className="space-y-5 p-5">

          <div>
            <h2 className="text-lg font-semibold">
              School Directory
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              View and manage registered schools.
            </p>
          </div>

          {/* Search and filters */}
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                className="pl-9"
                placeholder="Search school name, code or LGA..."
                value={search}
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
              value={typeFilter}
              onValueChange={(value) => {
                setTypeFilter(value ?? "all");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full lg:w-40">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">
                  All School Types
                </SelectItem>

                <SelectItem value="PUBLIC">
                  Public
                </SelectItem>

                <SelectItem value="PRIVATE">
                  Private
                </SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="ghost"
              onClick={() => {
                setSearch("");
                setStateFilter("all");
                setTypeFilter("all");
                setPage(1);
              }}
            >
              Reset
            </Button>
          </div>

          {/* School table */}
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>School</TableHead>

                  {isNationalAdmin && (
                    <TableHead>State</TableHead>
                  )}

                  <TableHead>LGA</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Participants</TableHead>
                  <TableHead>Verified</TableHead>

                  <TableHead className="text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {visibleSchools.map((school) => {
                  const counts = schoolCounts.get(school.id) ?? {
                    total: 0,
                    verified: 0,
                  };

                  return (
                    <TableRow key={school.id}>

                      <TableCell>
                        <Link
                          href={`/schools/${school.id}`}
                          className="flex min-w-55 items-center gap-3"
                        >
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <SchoolIcon className="size-5" />
                          </div>

                          <div>
                            <p className="font-medium hover:text-primary">
                              {school.name}
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                              {school.schoolCode}
                            </p>
                          </div>
                        </Link>
                      </TableCell>

                      {isNationalAdmin && (
                        <TableCell>
                          {getStateName(school.stateId)}
                        </TableCell>
                      )}

                      <TableCell>{school.lga}</TableCell>

                      <TableCell>
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs capitalize">
                          {school.schoolType.toLowerCase()}
                        </span>
                      </TableCell>

                      <TableCell>
                        {counts.total}
                      </TableCell>

                      <TableCell>
                        <span className="font-medium text-emerald-600 dark:text-emerald-400">
                          {counts.verified}
                        </span>
                      </TableCell>

                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="School actions"
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>

                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>
                              <Link
                                href={`/schools/${school.id}`}
                                className="flex items-center"
                              >
                                <Eye className="mr-2 size-4" />
                                View School
                              </Link>
                            </DropdownMenuItem>

                            <DropdownMenuItem>
                              <Link
                                href={`/schools/${school.id}/edit`}
                                className="flex items-center"
                              >
                                <Pencil className="mr-2 size-4" />
                                Edit School
                              </Link>
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              className="text-destructive"
                              onSelect={() => setDeleteTarget(school)}
                            >
                              <Trash2 className="mr-2 size-4" />
                              Archive School
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}

                {!visibleSchools.length && (
                  <TableRow>
                    <TableCell
                      colSpan={isNationalAdmin ? 7 : 6}
                      className="h-40 text-center"
                    >
                      <SchoolIcon className="mx-auto mb-3 size-8 text-muted-foreground" />

                      <p className="font-medium">
                        No schools found
                      </p>

                      <p className="mt-1 text-sm text-muted-foreground">
                        Try changing your filters.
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
              {filtered.length} schools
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

      {/* Archive confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Archive school?
            </AlertDialogTitle>

            <AlertDialogDescription>
              {deleteTarget?.name} will be removed from
              the active school directory. Schools with
              active participants cannot be archived.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>

            <AlertDialogAction onClick={handleDelete}>
              Archive School
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
