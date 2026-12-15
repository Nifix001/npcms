"use client";

import { History } from "lucide-react";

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

import { useAdmin } from "@/providers/admin-provider";

import {
  useNPCMSStore,
} from "@/stores/npcms-store";

export function PhotoUploadHistory() {
  const { admin, isNationalAdmin } = useAdmin();

  const jobs = useNPCMSStore(
    (state) => state.photoUploadJobs
  );

  const history = jobs.filter(
    (job) =>
      isNationalAdmin ||
      job.stateId === admin.stateId
  );

  return (
    <Card className="shadow-none">
      <CardContent className="space-y-5 p-5">
        <div className="flex items-center gap-3">
          <History className="size-5 text-primary" />

          <div>
            <h2 className="text-lg font-semibold">
              Legacy Photo Upload History
            </h2>

            <p className="text-sm text-muted-foreground">
              Previous upload attempts recorded on this browser.
              These records are not the official database-backed
              bulk job history.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>File Name</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead>Unsuccessful</TableHead>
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

                  <TableCell>
                    {job.mode}
                  </TableCell>

                  <TableCell>
                    {job.totalFiles}
                  </TableCell>

                  <TableCell className="text-emerald-600">
                    {job.successfulFiles}
                  </TableCell>

                  <TableCell className="text-red-600">
                    {job.failedFiles}
                  </TableCell>

                  <TableCell>
                    <Badge variant="outline">
                      {job.status.replaceAll("_", " ")}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    {job.uploadedByName}
                  </TableCell>

                  <TableCell>
                    {new Date(
                      job.uploadedAt
                    ).toLocaleString("en-NG")}
                  </TableCell>
                </TableRow>
              ))}

              {!history.length && (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No photo upload history available.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
