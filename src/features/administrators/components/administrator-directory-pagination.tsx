import Link from "next/link";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import {
  buildAdministratorDirectoryUrl,
} from "../utils/administrator-directory-query";

import type {
  AdministratorDirectoryFilters,
  AdministratorDirectoryPagination as Pagination,
} from "../types/administrator-directory.types";


interface Props {

  filters: AdministratorDirectoryFilters;

  pagination: Pagination;

}


const linkClassName =
  "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-md border px-3 text-sm transition-colors hover:bg-muted";

const disabledClassName =
  "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-md border px-3 text-sm opacity-40";


export function AdministratorDirectoryPagination({
  filters,
  pagination,
}: Props) {

  const {
    page,
    pageSize,
    total,
    totalPages,
  } = pagination;


  const start =
    total === 0

      ? 0

      : (page - 1) *
          pageSize + 1;


  const end =
    Math.min(
      page * pageSize,

      total
    );


  const hasPrevious =
    page > 1;

  const hasNext =
    page < totalPages;


  const visiblePages =
    Array.from(

      {
        length: totalPages,
      },

      (_, index) =>
        index + 1

    ).filter(

      (number) =>

        Math.abs(
          number - page
        ) <= 2

    );


  function pageUrl(
    targetPage: number
  ) {

    return buildAdministratorDirectoryUrl(

      filters,

      {
        page: targetPage,
      }

    );

  }


  return (

    <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 lg:flex-row lg:items-center lg:justify-between">

      <p className="text-sm text-muted-foreground">

        Showing

        {" "}

        <span className="font-medium text-foreground">
          {start}
        </span>

        {" "}to{" "}

        <span className="font-medium text-foreground">
          {end}
        </span>

        {" "}of{" "}

        <span className="font-medium text-foreground">
          {total}
        </span>

        {" "}administrators

      </p>


      <nav

        aria-label="Administrator directory pagination"

        className="flex flex-wrap items-center gap-1"

      >

        {hasPrevious ? (

          <Link

            href={pageUrl(1)}

            scroll={false}

            className={linkClassName}

            aria-label="First page"

          >

            <ChevronsLeft className="size-4" />

          </Link>

        ) : (

          <span
            aria-disabled="true"
            className={disabledClassName}
          >

            <ChevronsLeft className="size-4" />

          </span>

        )}


        {hasPrevious ? (

          <Link

            href={
              pageUrl(page - 1)
            }

            scroll={false}

            className={linkClassName}

            aria-label="Previous page"

          >

            <ChevronLeft className="size-4" />

          </Link>

        ) : (

          <span
            aria-disabled="true"
            className={disabledClassName}
          >

            <ChevronLeft className="size-4" />

          </span>

        )}


        {visiblePages.map((number) => (

          <Link

            key={number}

            href={pageUrl(number)}

            scroll={false}

            aria-current={
              number === page
                ? "page"
                : undefined
            }

            className={

              number === page

                ? "inline-flex h-9 min-w-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground"

                : linkClassName

            }

          >

            {number}

          </Link>

        ))}


        {hasNext ? (

          <Link

            href={
              pageUrl(page + 1)
            }

            scroll={false}

            className={linkClassName}

            aria-label="Next page"

          >

            <ChevronRight className="size-4" />

          </Link>

        ) : (

          <span
            aria-disabled="true"
            className={disabledClassName}
          >

            <ChevronRight className="size-4" />

          </span>

        )}


        {hasNext ? (

          <Link

            href={
              pageUrl(totalPages)
            }

            scroll={false}

            className={linkClassName}

            aria-label="Last page"

          >

            <ChevronsRight className="size-4" />

          </Link>

        ) : (

          <span
            aria-disabled="true"
            className={disabledClassName}
          >

            <ChevronsRight className="size-4" />

          </span>

        )}

      </nav>


      <p className="text-xs text-muted-foreground">

        Page {page} of {totalPages}

      </p>

    </div>

  );

}