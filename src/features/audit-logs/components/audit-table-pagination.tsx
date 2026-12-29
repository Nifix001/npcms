import Link from "next/link";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import {
  buildAuditQueryUrl,
} from "../utils/audit-presentation.utils";

import {
  AUDIT_QUERY_LIMITS,
} from "../constants/audit-query.constants";

import type {
  AuditQuery,
  AuditPagination,
} from "../types/audit-query.types";

interface AuditTablePaginationProps {

  query: AuditQuery;

  pagination: AuditPagination;

}

const buttonClass =
  "inline-flex h-9 items-center justify-center gap-1 " +
  "rounded-md border px-3 text-sm hover:bg-muted";

const disabledClass =
  "inline-flex h-9 items-center justify-center gap-1 " +
  "rounded-md border px-3 text-sm opacity-40";

export function AuditTablePagination({

  query,

  pagination,

}: AuditTablePaginationProps) {

  const {
    page,
    pageSize,
    total,
    totalPages,
  } = pagination;

  const lastPage = Math.min(
    totalPages,
    AUDIT_QUERY_LIMITS.MAX_PAGE
  );

  const hasPrevious = page > 1;

  const hasNext = page < lastPage;

  const start = total === 0
    ? 0
    : Math.min(
        (page - 1) * pageSize + 1,
        total
      );

  const end = Math.min(
    page * pageSize,
    total
  );

  return (

    <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">

      <div>

        <p className="text-sm text-muted-foreground">

          Showing {start.toLocaleString()}–
          {end.toLocaleString()} of{" "}
          {total.toLocaleString()} records

        </p>

        {totalPages > lastPage && (

          <p className="mt-1 text-xs text-muted-foreground">

            Refine your filters to access older records.

          </p>

        )}

      </div>

      <nav
        aria-label="Audit log pagination"
        className="flex flex-wrap items-center gap-2"
      >

        {hasPrevious ? (

          <Link
            href={buildAuditQueryUrl(query, {
              page: 1,
            })}
            className={buttonClass}
            aria-label="First page"
          >

            <ChevronsLeft className="size-4" />

          </Link>

        ) : (

          <span
            className={disabledClass}
            aria-disabled="true"
          >

            <ChevronsLeft className="size-4" />

          </span>

        )}

        {hasPrevious ? (

          <Link
            href={buildAuditQueryUrl(query, {
              page: page - 1,
            })}
            className={buttonClass}
          >

            <ChevronLeft className="size-4" />

            Previous

          </Link>

        ) : (

          <span
            className={disabledClass}
            aria-disabled="true"
          >

            <ChevronLeft className="size-4" />

            Previous

          </span>

        )}

        <span className="px-2 text-sm font-medium">

          {page} / {lastPage}

        </span>

        {hasNext ? (

          <Link
            href={buildAuditQueryUrl(query, {
              page: page + 1,
            })}
            className={buttonClass}
          >

            Next

            <ChevronRight className="size-4" />

          </Link>

        ) : (

          <span
            className={disabledClass}
            aria-disabled="true"
          >

            Next

            <ChevronRight className="size-4" />

          </span>

        )}

        {hasNext ? (

          <Link
            href={buildAuditQueryUrl(query, {
              page: lastPage,
            })}
            className={buttonClass}
            aria-label="Last page"
          >

            <ChevronsRight className="size-4" />

          </Link>

        ) : (

          <span
            className={disabledClass}
            aria-disabled="true"
          >

            <ChevronsRight className="size-4" />

          </span>

        )}

      </nav>

    </div>

  );

}