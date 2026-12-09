"use client";

import { useState } from "react";

import {
  History,
  ChevronLeft,
  ChevronRight,
  Loader2,
  FileText,
} from "lucide-react";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import {
  Button,
} from "@/components/ui/button";

import {
  Badge,
} from "@/components/ui/badge";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  DOCUMENT_TYPE_LABELS,
} from "../types/document.types";

import {
  useParticipantDocumentHistory,
} from "../hooks/use-document-management";

import {
  DocumentPreview,
} from "./document-preview";

const PAGE_SIZE = 10;

export function DocumentHistory({
  participantId,
}: {
  participantId?: string;
}) {
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const query = useParticipantDocumentHistory(
    participantId,
    page,
    PAGE_SIZE
  );

  const records = query.data?.data ?? [];
  const total = query.data?.total ?? 0;

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const selected = records.find(
    (document) => document.id === selectedId
  );

  return (
    <Card className="shadow-none">
      <CardContent className="space-y-5 p-5">
        <div className="flex items-center gap-3">
          <History className="size-5 text-primary" />

          <div>
            <h2 className="text-lg font-semibold">
              Document History
            </h2>

            <p className="text-sm text-muted-foreground">
              Current uploads and previous document versions.
            </p>
          </div>
        </div>

        {query.error && (
          <p className="text-sm text-destructive">
            Unable to load document history: {query.error.message}
          </p>
        )}

        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Registration ID</TableHead>
                <TableHead>Document</TableHead>
                <TableHead>Filename</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Uploaded By</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>View</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {query.isLoading && !records.length && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-24 text-center text-muted-foreground"
                  >
                    <Loader2 className="mr-2 inline size-4 animate-spin" />
                    Loading document history...
                  </TableCell>
                </TableRow>
              )}

              {records.map((document) => {
                const historical = !document.isCurrent;

                return (
                  <TableRow key={document.id}>
                    <TableCell>
                      {document.registrationId}
                    </TableCell>

                    <TableCell>
                      {DOCUMENT_TYPE_LABELS[document.type]}
                    </TableCell>

                    <TableCell className="max-w-52 truncate">
                      {document.fileName}
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          historical
                            ? "bg-muted text-muted-foreground"
                            : "bg-emerald-500/10 text-emerald-600"
                        }
                      >
                        {document.storageDeletedAt
                          ? "Storage removed"
                          : historical
                            ? "Replaced"
                            : "Current"}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      {document.uploadedByName}
                    </TableCell>

                    <TableCell>
                      {new Date(
                        document.uploadedAt
                      ).toLocaleString("en-NG")}
                    </TableCell>

                    <TableCell>
                      {document.isCurrent &&
                      document.reference ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setSelectedId(document.id)
                          }
                        >
                          <FileText className="mr-2 size-4" />
                          View
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Historical
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}

              {!records.length &&
                !query.isLoading &&
                !query.error && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="h-24 text-center text-muted-foreground"
                    >
                      No document history available.
                    </TableCell>
                  </TableRow>
                )}
            </TableBody>
          </Table>
        </div>

        {selected?.isCurrent && selected.reference && (
          <DocumentPreview
            key={selected.id}
            reference={selected.reference}
            participantId={selected.participantId}
            type={selected.type}
          />
        )}

        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {total} documents
          </p>

          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="outline"
              aria-label="Previous page"
              disabled={currentPage === 1 || query.isFetching}
              onClick={() => {
                setSelectedId(null);
                setPage(currentPage - 1);
              }}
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
              disabled={
                currentPage === totalPages || query.isFetching
              }
              onClick={() => {
                setSelectedId(null);
                setPage(currentPage + 1);
              }}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
