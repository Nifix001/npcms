"use client";

import { useMemo, useState } from "react";

import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
} from "lucide-react";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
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

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import type {
  RegistrationSummary,
} from "../types/dashboard.types";
import Link from "next/link";

interface RegistrationTableProps {
  data: RegistrationSummary[];
  mode: "state" | "school";
  onSelectState?: (stateCode: string) => void;
}

const PAGE_SIZE = 7;

export function RegistrationTable({
  data,
  mode,
  onSelectState,
}: RegistrationTableProps) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("participants");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const records = data.filter((item) =>
      item.name.toLowerCase().includes(
        search.toLowerCase()
      )
    );

    return records.sort((a, b) => {
      if (sort === "name") {
        return a.name.localeCompare(b.name);
      }

      if (sort === "verified") {
        return b.verified - a.verified;
      }

      if (sort === "rate") {
        return (
          b.verified / (b.participants || 1) -
          a.verified / (a.participants || 1)
        );
      }

      return b.participants - a.participants;
    });
  }, [data, search, sort]);

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const start = (currentPage - 1) * PAGE_SIZE;

  const visibleRows = filtered.slice(
    start,
    start + PAGE_SIZE
  );

  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader>
        <CardTitle className="text-base">
          {mode === "state"
            ? "State Registration Overview"
            : "School Registration Overview"}
        </CardTitle>

        <CardDescription>
          Registration and verification performance by{" "}
          {mode === "state" ? "jurisdiction" : "school"}.
        </CardDescription>

        <div className="flex flex-col gap-3 pt-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              aria-label={`Search ${mode}s`}
              placeholder={`Search ${mode}s...`}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>

          <Select
            value={sort}
            onValueChange={(value) => {
              if (value !== null) {
                setSort(value);
                setPage(1);
              }
            }}
          >
            <SelectTrigger
              aria-label="Sort registration records"
              className="w-full sm:w-45"
            >
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="participants">
                Most participants
              </SelectItem>

              <SelectItem value="verified">
                Most verified
              </SelectItem>

              <SelectItem value="rate">
                Verification rate
              </SelectItem>

              <SelectItem value="name">
                Alphabetical
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead>
                  {mode === "state" ? "State" : "School"}
                </TableHead>

                {mode === "state" && (
                  <TableHead>Schools</TableHead>
                )}

                <TableHead>Participants</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Pending</TableHead>
                <TableHead>Progress</TableHead>

                {mode === "state" && (
                  <TableHead className="text-right">
                    Action
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>

            <TableBody>
              {visibleRows.map((item) => {
                const percentage = item.participants
                  ? Math.round(
                    (item.verified /
                      item.participants) *
                    100
                  )
                  : 0;

                return (
                  <TableRow key={item.id}>
                    <TableCell className="min-w-40 font-medium">
                      {item.name}
                    </TableCell>

                    {mode === "state" && (
                      <TableCell>
                        {item.schools ?? 0}
                      </TableCell>
                    )}

                    <TableCell>
                      {item.participants.toLocaleString("en-NG")}
                    </TableCell>

                    <TableCell className="text-emerald-600 dark:text-emerald-400">
                      {item.verified.toLocaleString("en-NG")}
                    </TableCell>

                    <TableCell className="text-amber-600 dark:text-amber-400">
                      {item.pending.toLocaleString("en-NG")}
                    </TableCell>

                    <TableCell>
                      <div className="min-w-25 space-y-1">
                        <span className="text-xs font-medium">
                          {percentage}%
                        </span>

                        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{
                              width: `${percentage}%`,
                            }}
                          />
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      {mode === "school" ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`View ${item.name}`}
                          nativeButton={false}
                          render={<Link href={`/schools/${item.id}`} />}
                        >
                          <ArrowUpRight className="size-4" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`View ${item.name}`}
                          onClick={() => onSelectState?.(item.id)}
                        >
                          <ArrowUpRight className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}

              {!visibleRows.length && (
                <TableRow>
                  <TableCell
                  colSpan={mode === "state" ? 7 : 6}
                    className="h-28 text-center text-muted-foreground"
                  >
                    No matching records found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Showing {filtered.length ? start + 1 : 0}
            {"–"}
            {Math.min(start + PAGE_SIZE, filtered.length)}
            {" of "}
            {filtered.length} records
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

            <span className="text-xs">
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
      </CardContent>
    </Card>
  );
}
