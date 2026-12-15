"use client";

import { useRef, useState } from "react";
import Link from "next/link";

import {
  FileSpreadsheet,
  Download,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Files,
  Users,
  Loader2,
  X,
  ChevronLeft,
  ChevronRight,
  History,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  useSchools,
} from "@/features/schools/hooks/use-schools";

import {
  useImportJobs,
} from "@/features/bulk-management/hooks/use-import-jobs";

import {
  useParticipants,
} from "@/features/participants/hooks/use-participants";

import {
  StatCard,
} from "@/features/dashboard/components/stat-card";

import {
  ImportJobHistory,
} from "@/features/bulk-management/components/import-job-history";

import type {
  BulkJobOptions,
} from "@/features/bulk-management/types/bulk-job-options.types";

import {
  downloadRegistrationTemplate,
} from "../services/excel-template";

import {
  parseParticipantSpreadsheet,
} from "../services/excel-parser";

import type {
  ImportRow,
  ImportRowStatus,
} from "../types/import.types";

const PAGE_SIZE = 10;

const STATUS_STYLES: Record<ImportRowStatus, string> = {
  VALID:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",

  IMPORTED:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",

  INVALID:
    "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400",

  DUPLICATE:
    "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",

  FAILED:
    "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400",
};

interface BulkUploadPageProps {
  options: BulkJobOptions;
}

export function BulkUploadPage({
  options,
}: BulkUploadPageProps) {
  const { admin, isNationalAdmin } = useAdmin();

  const {
    data: databaseJobs,
    isPending: jobsPending,
    isError: jobsError,
  } = useImportJobs(admin.id, {
    page: 1,
    pageSize: 20,
  });

  const schools = useSchools();
  const participants = useParticipants();

  const importJobs = useNPCMSStore(
    (state) => state.importJobs
  );

  const importParticipants = useNPCMSStore(
    (state) => state.importParticipants
  );

  const fileInput = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<ImportRow[]>([]);

  const [parsing, setParsing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const importing = false;

  const [dragging, setDragging] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [completed, setCompleted] = useState(false);

  const history = importJobs.filter(
    (job) =>
      isNationalAdmin ||
      job.stateId === admin.stateId
  );

  const validCount = rows.filter(
    (row) => row.status === "VALID"
  ).length;

  const invalidCount = rows.filter(
    (row) =>
      row.status === "INVALID" ||
      row.status === "DUPLICATE" ||
      row.status === "FAILED"
  ).length;

  const importedCount = rows.filter(
    (row) => row.status === "IMPORTED"
  ).length;

  const filtered = rows.filter((row) => {
    const text = [
      row.participantName,
      row.schoolName,
      row.stateId,
      row.registrationId ?? "",
    ].join(" ").toLowerCase();

    return (
      text.includes(search.toLowerCase()) &&
      (filter === "all" || row.status === filter)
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

  async function handleDownload() {
    setDownloading(true);

    try {
      await downloadRegistrationTemplate(
        schools,
        admin
      );

      toast.success("Registration template downloaded.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to download template."
      );
    } finally {
      setDownloading(false);
    }
  }

  function resetUpload() {
    setRows([]);
    setFileName("");
    setFilter("all");
    setSearch("");
    setPage(1);
    setCompleted(false);

    if (fileInput.current) {
      fileInput.current.value = "";
    }
  }

  async function handleFile(file?: File) {
    if (!file || parsing || importing) return;

    resetUpload();
    setFileName(file.name);
    setParsing(true);

    try {
      const result = await parseParticipantSpreadsheet(
        file,
        schools,
        participants,
        admin
      );

      setRows(result);

      const valid = result.filter(
        (row) => row.status === "VALID"
      ).length;

      toast.success(
        `Spreadsheet validated. ${valid} valid records found.`
      );
    } catch (error) {
      setFileName("");

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to read spreadsheet."
      );
    } finally {
      setParsing(false);

      if (fileInput.current) {
        fileInput.current.value = "";
      }
    }
  }

  function handleImport() {
    setConfirmOpen(false);

    toast.info(
      "Database-backed bulk registration is not yet available. " +
      "You can prepare and preview your spreadsheet."
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Bulk Registration
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Register multiple participants using Excel spreadsheets.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Secure Import Jobs"
          value={databaseJobs?.total ?? 0}
          description={
            jobsPending
              ? "Loading import jobs..."
              : jobsError
                ? "Import count unavailable"
                : "Database-backed registration batches"
          }
          icon={Files}
          variant="blue"
        />

        <StatCard
          title="Valid Preview Records"
          value={validCount}
          description="Valid records in the current spreadsheet"
          icon={Users}
          variant="green"
        />

        <StatCard
          title="Invalid Preview Records"
          value={invalidCount}
          description="Records requiring correction"
          icon={AlertCircle}
          variant="amber"
        />
      </div>

      <div className="rounded-lg border bg-muted/30 p-4 text-sm">
        {isNationalAdmin
          ? "You can import participants across all registered jurisdictions."
          : `You can only import participants assigned to ${admin.stateName}.`}
        {" "}All imported participants require separate verification.
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="shadow-none">
          <CardContent className="space-y-5 p-6">
            <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileSpreadsheet className="size-6" />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Download Registration Template
              </h2>

              <p className="mt-2 text-sm text-muted-foreground">
                Use the official NPCMS Excel template to prepare
                participant records before uploading.
              </p>
            </div>

            <div className="space-y-2 text-sm">
              {[
                "Participant registration columns",
                "Registered school codes",
                "State and jurisdiction codes",
                "Spreadsheet instructions",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2"
                >
                  <CheckCircle2 className="size-4 text-primary" />
                  {item}
                </div>
              ))}
            </div>

            <Button
              className="w-full"
              disabled={downloading}
              onClick={handleDownload}
            >
              {downloading ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Download className="mr-2 size-4" />
              )}

              Download Excel Template
            </Button>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardContent className="space-y-4 p-6">
            <h2 className="text-lg font-semibold">
              Upload Spreadsheet
            </h2>

            <input
              ref={fileInput}
              type="file"
              accept=".xlsx"
              className="hidden"
              disabled={parsing || importing}
              onChange={(event) =>
                handleFile(event.target.files?.[0])
              }
            />

            <div
              onDragOver={(event) => {
                event.preventDefault();

                if (!parsing && !importing) {
                  setDragging(true);
                }
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);

                if (!parsing && !importing) {
                  handleFile(event.dataTransfer.files[0]);
                }
              }}
              className={`flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${dragging
                ? "border-primary bg-primary/5"
                : "border-border bg-muted/20"
                }`}
            >
              {parsing ? (
                <Loader2 className="size-10 animate-spin text-primary" />
              ) : (
                <UploadCloud className="size-10 text-primary" />
              )}

              <p className="font-medium">
                {parsing
                  ? "Validating spreadsheet..."
                  : "Drag and drop your Excel file"}
              </p>

              <p className="text-xs text-muted-foreground">
                XLSX only · Maximum 5 MB · 2,000 records
              </p>

              <Button
                variant="outline"
                disabled={parsing || importing}
                onClick={() => fileInput.current?.click()}
              >
                Browse Files
              </Button>
            </div>

            {fileName && (
              <div className="flex items-center gap-3 rounded-lg border p-3">
                <FileSpreadsheet className="size-5 shrink-0 text-primary" />

                <span className="flex-1 truncate text-sm">
                  {fileName}
                </span>

                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Remove spreadsheet"
                  disabled={parsing || importing}
                  onClick={resetUpload}
                >
                  <X className="size-4" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
        <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/10 p-4">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />

          <div className="space-y-1">
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
              Bulk registration is being upgraded
            </p>

            <p className="text-sm text-muted-foreground">
              You can download registration templates and preview
              spreadsheet records. Final bulk registration will
              become available when secure database processing
              is enabled.
            </p>
          </div>
        </div>
      </div>

      {rows.length > 0 && (
        <Card className="shadow-none">
          <CardContent className="space-y-5 p-5">
            <div>
              <h2 className="text-lg font-semibold">
                {completed
                  ? "Import Results"
                  : "Validation Preview"}
              </h2>

              <p className="text-sm text-muted-foreground">
                Review spreadsheet records and validation errors.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                {
                  label: "Total Records",
                  value: rows.length,
                },
                {
                  label: "Valid",
                  value: validCount,
                },
                {
                  label: "Invalid / Failed",
                  value: invalidCount,
                },
                {
                  label: "Imported",
                  value: importedCount,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border p-4"
                >
                  <p className="text-xs text-muted-foreground">
                    {item.label}
                  </p>

                  <p className="mt-1 text-2xl font-bold">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                placeholder="Search import records..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />

              <select
                value={filter}
                onChange={(event) => {
                  setFilter(event.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-md border bg-background px-3 text-sm"
              >
                <option value="all">All Statuses</option>
                <option value="VALID">Valid</option>
                <option value="INVALID">Invalid</option>
                <option value="DUPLICATE">Duplicate</option>
                <option value="IMPORTED">Imported</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>

            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Excel Row</TableHead>
                    <TableHead>Participant</TableHead>
                    <TableHead>School</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {visible.map((row) => (
                    <TableRow key={row.rowNumber}>
                      <TableCell>
                        {row.rowNumber}
                      </TableCell>

                      <TableCell className="font-medium">
                        {row.participantName || "Unnamed"}
                      </TableCell>

                      <TableCell>
                        {row.schoolName || "Unknown"}
                      </TableCell>

                      <TableCell>
                        {row.stateId || "—"}
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={STATUS_STYLES[row.status]}
                        >
                          {row.status}
                        </Badge>
                      </TableCell>

                      <TableCell className="min-w-56 whitespace-normal">
                        {row.errors.length > 0 ? (
                          <div className="space-y-1">
                            {row.errors.map((error, index) => (
                              <p
                                key={index}
                                className="text-xs text-red-600 dark:text-red-400"
                              >
                                {error}
                              </p>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            {row.registrationId ||
                              "Ready for registration"}
                          </p>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}

                  {!visible.length && (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="h-24 text-center text-muted-foreground"
                      >
                        No matching records.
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

            {invalidCount > 0 && !completed && (
              <div className="flex gap-3 rounded-lg bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-400">
                <AlertCircle className="size-5 shrink-0" />

                Invalid and duplicate records will be skipped.
                Correct their spreadsheet values and upload
                them again when ready.
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
              <Button
                variant="outline"
                disabled={importing}
                onClick={resetUpload}
              >
                {completed ? "New Import" : "Cancel"}
              </Button>

              {completed ? (
                <Button >
                  <Link href="/participants" className="flex items-center">
                    View Participants
                  </Link>
                </Button>
              ) : (
                <Button disabled>
                  <UploadCloud className="mr-2 size-4" />
                  Bulk Registration Coming Soon
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <ImportJobHistory
        states={options.states}
        editions={options.editions}
      />

      <Card className="shadow-none">
        <CardContent className="space-y-5 p-5">
          <div className="flex items-center gap-3">
            <History className="size-5 text-primary" />

            <div>
              <h2 className="text-lg font-semibold">
                Legacy Import History
              </h2>

              <p className="text-sm text-muted-foreground">
                Previous browser-recorded import attempts.
                These records do not confirm registration
                in the central NPCMS database.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>File Name</TableHead>
                  <TableHead>Imported</TableHead>
                  <TableHead>Failed</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Administrator</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {history.slice(0, 20).map((job) => (
                  <TableRow key={job.id}>
                    <TableCell className="font-medium">
                      {job.fileName}
                    </TableCell>

                    <TableCell className="text-emerald-600">
                      {job.successfulRows}
                    </TableCell>

                    <TableCell className="text-red-600">
                      {job.failedRows}
                    </TableCell>

                    <TableCell>
                      <Badge variant="outline">
                        {job.status.replaceAll("_", " ")}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      {job.importedByName}
                    </TableCell>

                    <TableCell>
                      {new Date(job.importedAt).toLocaleString("en-NG")}
                    </TableCell>
                  </TableRow>
                ))}

                {!history.length && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="h-28 text-center text-muted-foreground"
                    >
                      No import history available.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Confirm Bulk Registration
            </AlertDialogTitle>

            <AlertDialogDescription>
              You are about to register {validCount} participants.
              Invalid and duplicate records will be skipped.
              All successfully imported participants will
              require verification.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction onClick={handleImport}>
              Confirm Import
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
