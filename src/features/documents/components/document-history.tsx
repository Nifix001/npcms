"use client";

import {
  useState,
} from "react";

import {
  History,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import {
  Button,
} from "@/components/ui/button";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  useAdmin,
} from "@/providers/admin-provider";

import {
  useNPCMSStore,
} from "@/stores/npcms-store";

import {
  DOCUMENT_TYPE_LABELS,
} from "../types/document.types";

import {
  DocumentPreview,
} from "./document-preview";

const PAGE_SIZE = 10;

export function DocumentHistory({
  participantId,
}: {
  participantId?: string;
}) {
  const { admin, isNationalAdmin } =
    useAdmin();

  const documents = useNPCMSStore(
    (state) => state.documents
  );

  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const records = documents.filter(
    (document) =>
      (
        isNationalAdmin ||
        document.stateId === admin.stateId
      ) &&
      (
        !participantId ||
        document.participantId ===
          participantId
      )
  );

  const selected = records.find(
    (item) => item.id === selectedId
  );

  const totalPages = Math.max(
    1,
    Math.ceil(records.length / PAGE_SIZE)
  );

  const currentPage = Math.min(
    page,
    totalPages
  );

  const visible = records.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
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
              Uploads and previous document versions.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  Registration ID
                </TableHead>

                <TableHead>Document</TableHead>
                <TableHead>Filename</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Uploaded By</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>View</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {visible.map((document) => (
                <TableRow key={document.id}>
                  <TableCell>
                    {document.registrationId}
                  </TableCell>

                  <TableCell>
                    {
                      DOCUMENT_TYPE_LABELS[
                        document.type
                      ]
                    }
                  </TableCell>

                  <TableCell className="max-w-52 truncate">
                    {document.fileName}
                  </TableCell>

                  <TableCell>
                    {document.previousReference
                      ? "Replacement"
                      : "Initial Upload"}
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
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setSelectedId(
                          document.id
                        )
                      }
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}

              {!visible.length && (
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

        {selected && (
          <DocumentPreview
            key={selected.id}
            reference={selected.reference}
            participantId={
              selected.participantId
            }
            type={selected.type}
          />
        )}

        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {records.length} documents
          </p>

          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="outline"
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
              size="icon"
              variant="outline"
              aria-label="Next page"
              disabled={
                currentPage === totalPages
              }
              onClick={() =>
                setPage(currentPage + 1)
              }
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
