
"use client";

import {
  useEffect,
  useState,
} from "react";

import { useQueryClient } from "@tanstack/react-query";

import {
  FileArchive,
  Loader2,
  UploadCloud,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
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

import {
  getPhotoManagementParticipantsByRegistrationIdsAction,
} from "../actions/photo.actions";

import {
  extractPhotoZipRegistrationIds,
  parsePhotoZip,
} from "../services/zip-parser";

import {
  saveParticipantPhoto,
  recordPhotoUploadJob,
} from "../services/save-participant-photo";

import {
  PHOTO_STATUS_LABELS,
  type PhotoUploadItem,
} from "../types/photo.types";

const PAGE_SIZE = 10;

function PhotoPreview({ blob }: { blob?: Blob }) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (!blob) return;

    let cancelled = false;
    const reader = new FileReader();

    reader.onload = () => {
      if (!cancelled) setUrl(String(reader.result));
    };

    reader.readAsDataURL(blob);

    return () => {
      cancelled = true;
      reader.abort();
    };
  }, [blob]);

  return (
    <div className="flex h-16 w-12 items-center justify-center overflow-hidden rounded border bg-muted">
      {blob && url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt="Passport preview"
          className="h-full w-full object-contain"
        />
      ) : (
        <FileArchive className="size-5 text-muted-foreground" />
      )}
    </div>
  );
}

export function BulkPhotoUpload() {
  const { admin } = useAdmin();
  const queryClient = useQueryClient();

  const [fileName, setFileName] = useState("");

  const [items, setItems] =
    useState<PhotoUploadItem[]>([]);

  const [parsing, setParsing] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [replace, setReplace] = useState(false);
  const [completed, setCompleted] = useState(false);

  const [confirmOpen, setConfirmOpen] =
    useState(false);

  const [progress, setProgress] = useState(0);

  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);

  const eligible = items.filter(
    (item) =>
      item.status === "MATCHED" ||
      (
        replace &&
        item.status === "REPLACEMENT_REQUIRED"
      )
  );

  const filtered = items.filter(
    (item) =>
      filter === "all" ||
      item.status === filter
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

  function reset() {
    setItems([]);
    setFileName("");
    setReplace(false);
    setCompleted(false);
    setProgress(0);
    setPage(1);
    setFilter("all");
  }

  async function handleFile(file?: File) {
    if (!file || parsing || uploading) {
      return;
    }

    reset();

    setFileName(file.name);
    setParsing(true);

    try {
      // Resolve only registration IDs found in this ZIP.
      // The server action returns participants visible to this administrator.
      const registrationIds =
        await extractPhotoZipRegistrationIds(file);

      const participants =
        await getPhotoManagementParticipantsByRegistrationIdsAction(
          registrationIds
        );

      const result = await parsePhotoZip(
        file,
        participants
      );

      setItems(result);

      toast.success(
        "ZIP archive validated successfully."
      );
    } catch (error) {
      setFileName("");

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to read ZIP archive."
      );
    } finally {
      setParsing(false);
    }
  }

  async function handleUpload() {
    if (
      uploading ||
      completed ||
      !eligible.length
    ) {
      return;
    }

    setConfirmOpen(false);
    setUploading(true);
    setProgress(0);

    let successful = 0;
    let processed = 0;

    const results: PhotoUploadItem[] = [];

    try {
      for (const item of items) {
        const canUpload =
          item.status === "MATCHED" ||
          (
            replace &&
            item.status === "REPLACEMENT_REQUIRED"
          );

        if (
          !canUpload ||
          !item.photo ||
          !item.participantId
        ) {
          results.push(item);

          continue;
        }

        try {
          await saveParticipantPhoto(
            item.participantId,
            item.photo,
            admin,
            replace,
            item.expectedReference
          );

          successful++;

          results.push({
            ...item,

            status: "UPLOADED",
            message: "Photograph saved successfully.",

            // Release the preview Blob.
            photo: null,
          });
        } catch (error) {
          results.push({
            ...item,

            status: "FAILED",

            message:
              error instanceof Error
                ? error.message
                : "Upload failed.",
          });
        }

        processed++;

        setProgress(
          Math.round(
            processed / eligible.length * 100
          )
        );
      }

      setItems(results);
      setCompleted(true);

      if (successful > 0) {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: [
              "photo-management-participants",
              admin.id,
            ],
          }),
          queryClient.invalidateQueries({
            queryKey: [
              "photo-management-summary",
              admin.id,
            ],
          }),
          queryClient.invalidateQueries({
            queryKey: ["photo-management-participant"],
          }),
        ]);
      }

      setFilter("all");
      setPage(1);

      try {
        recordPhotoUploadJob(
          fileName,
          "BULK",
          items.length,
          successful,
          admin
        );
      } catch {
        toast.warning(
          "Unable to record upload history."
        );
      }

      if (successful > 0) {
        toast.success(
          `${successful} photographs uploaded successfully.`
        );
      } else {
        toast.error(
          "No photographs were uploaded."
        );
      }
    } finally {
      setUploading(false);
    }
  }

  return (
    <Card className="shadow-none">
      <CardContent className="space-y-6 p-6">
        <div>
          <h2 className="text-lg font-semibold">
            Bulk Passport Upload
          </h2>

          <p className="text-sm text-muted-foreground">
            Upload a ZIP archive containing participant photographs.
          </p>
        </div>

        <div className="rounded-lg border bg-muted/30 p-4 text-sm">
          <p className="font-medium">
            Required filename format
          </p>

          <code className="mt-2 block break-all text-primary">
            NPC-2027-ON-000001.jpg
          </code>

          <p className="mt-2 text-muted-foreground">
            Use the exact registration number assigned to each participant.
          </p>
        </div>

        <div
          className="flex min-h-52 flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed p-6"
          onDragOver={(event) =>
            event.preventDefault()
          }
          onDrop={(event) => {
            event.preventDefault();

            void handleFile(
              event.dataTransfer.files[0]
            );
          }}
        >
          {parsing ? (
            <Loader2 className="size-10 animate-spin text-primary" />
          ) : (
            <FileArchive className="size-10 text-primary" />
          )}

          <p className="font-medium">
            {parsing
              ? "Validating ZIP archive..."
              : "Drag and drop passport ZIP"}
          </p>

          <Input
            type="file"
            aria-label="Choose passport ZIP archive"
            accept=".zip"
            disabled={parsing || uploading}
            className="max-w-sm"
            onChange={(event) => {
              void handleFile(
                event.target.files?.[0]
              );

              event.target.value = "";
            }}
          />

          <p className="text-xs text-muted-foreground">
            Maximum 25 MB · 100 files
          </p>
        </div>

        {fileName && (
          <p className="text-sm font-medium">
            Selected archive: {fileName}
          </p>
        )}

        {items.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                {
                  label: "Total Files",
                  value: items.length,
                },
                {
                  label: "Ready",
                  value: eligible.length,
                },
                {
                  label: "Uploaded",
                  value: items.filter(
                    (item) =>
                      item.status === "UPLOADED"
                  ).length,
                },
                {
                  label: "Invalid / Failed",
                  value: items.filter(
                    (item) =>
                      [
                        "INVALID",
                        "UNMATCHED",
                        "UNAUTHORIZED",
                        "DUPLICATE",
                        "FAILED",
                      ].includes(item.status)
                  ).length,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border p-4"
                >
                  <p className="text-xs text-muted-foreground">
                    {stat.label}
                  </p>

                  <p className="mt-1 text-2xl font-bold">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <select
              aria-label="Filter upload results"
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value);
                setPage(1);
              }}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              <option value="all">
                All Statuses
              </option>

              {Object.entries(
                PHOTO_STATUS_LABELS
              ).map(([value, label]) => (
                <option
                  key={value}
                  value={value}
                >
                  {label}
                </option>
              ))}
            </select>

            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Preview</TableHead>
                    <TableHead>Filename</TableHead>
                    <TableHead>Participant</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {visible.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <PhotoPreview
                          key={item.id}
                          blob={item.photo?.blob}
                        />
                      </TableCell>

                      <TableCell className="text-xs">
                        {item.fileName}
                      </TableCell>

                      <TableCell>
                        {item.participantName || "—"}
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            [
                              "MATCHED",
                              "UPLOADED",
                            ].includes(item.status)
                              ? "bg-emerald-500/10 text-emerald-600"
                              : item.status ===
                                  "REPLACEMENT_REQUIRED"
                                ? "bg-amber-500/10 text-amber-600"
                                : "bg-red-500/10 text-red-600"
                          }
                        >
                          {PHOTO_STATUS_LABELS[item.status]}
                        </Badge>
                      </TableCell>

                      <TableCell className="min-w-48 whitespace-normal text-xs">
                        {item.message}
                      </TableCell>
                    </TableRow>
                  ))}

                  {!visible.length && (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-10 text-center"
                      >
                        No matching files.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {filtered.length} files
              </p>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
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
                  variant="outline"
                  size="icon"
                  aria-label="Next page"
                  disabled={currentPage === totalPages}
                  onClick={() =>
                    setPage(currentPage + 1)
                  }
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>

            {!completed && (
              <div className="flex items-start gap-3 rounded-lg bg-amber-500/10 p-4">
                <Checkbox
                  id="bulk-replacement"
                  checked={replace}
                  disabled={uploading}
                  onCheckedChange={(value) =>
                    setReplace(value === true)
                  }
                />

                <label
                  htmlFor="bulk-replacement"
                  className="text-sm"
                >
                  Allow replacement of existing photographs.
                  Replaced participants will require verification again.
                </label>
              </div>
            )}

            {uploading && (
              <div className="space-y-2">
                <p className="text-sm">
                  Uploading photographs: {progress}%
                </p>

                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{
                      width: `${progress}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 border-t pt-5">
              <Button
                variant="outline"
                disabled={uploading}
                onClick={reset}
              >
                {completed
                  ? "New Upload"
                  : "Cancel"}
              </Button>

              {!completed && (
                <Button
                  disabled={
                    !eligible.length ||
                    uploading
                  }
                  onClick={() =>
                    setConfirmOpen(true)
                  }
                >
                  {uploading ? (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  ) : (
                    <UploadCloud className="mr-2 size-4" />
                  )}

                  Upload {eligible.length} Photographs
                </Button>
              )}
            </div>
          </>
        )}

        <AlertDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Confirm Bulk Photo Upload
              </AlertDialogTitle>

              <AlertDialogDescription>
                You are about to upload {eligible.length}
                {" "}photographs. Invalid and unmatched files
                will be skipped. Participants whose photographs
                change will require verification again.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <AlertDialogFooter>
              <AlertDialogCancel>
                Cancel
              </AlertDialogCancel>

              <AlertDialogAction
                onClick={handleUpload}
              >
                Confirm Upload
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
