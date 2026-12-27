"use client";

import {
  useRef,
  useState,
} from "react";

import {
  CreditCard,
  Download,
  Loader2,
  Search,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { toast } from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  Input,
} from "@/components/ui/input";

import {
  issueParticipantIdCardAction,
} from "../actions/id-card-issuance.actions";

import {
  listBulkIdCardCandidatesAction,
} from "../actions/bulk-id-card.actions";

import {
  BULK_ID_CARD_LIMITS,
} from "../constants/bulk-id-card.constants";

import {
  chunkItems,
  createBulkIdCardFileName,
  getBulkPrintPageCount,
} from "../utils/bulk-id-card-layout";

import type {
  BulkIdCardCandidate,
  BulkIdCardCandidateResult,
  BulkIdCardItem,
  BulkIdCardOptions,
  BulkIdCardFormat,
} from "../types/bulk-id-card.types";

interface Props {
  options: BulkIdCardOptions;

  initialCandidates:
    BulkIdCardCandidateResult;
}

export function BulkIdCardCentre({
  options,
  initialCandidates,
}: Props) {
  const [candidates, setCandidates] =
    useState(initialCandidates);

  const [stateId, setStateId] =
    useState(
      options.restrictedStateId ??
        ""
    );

  const [schoolId, setSchoolId] =
    useState("");

  const [editionId, setEditionId] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [selected, setSelected] =
    useState<
      Record<
        string,
        BulkIdCardCandidate
      >
    >({});

  const [items, setItems] =
    useState<BulkIdCardItem[]>([]);

  const [format, setFormat] =
    useState<BulkIdCardFormat>(
      "A4"
    );

  const [loading, setLoading] =
    useState(false);

  const [issuing, setIssuing] =
    useState(false);

  const [
    downloadingBatch,
    setDownloadingBatch,
  ] = useState<number | null>(
    null
  );

  const [error, setError] =
    useState<string | null>(
      null
    );

  const busyRef =
    useRef(false);

  const busy =
    loading ||
    issuing ||
    downloadingBatch !== null;

  const selectedRows =
    Object.values(selected);

  const successfulItems =
    items.filter(
      (item) =>
        item.status === "ISSUED" ||
        item.status === "EXISTING"
    );

  const failedItems =
    items.filter(
      (item) =>
        item.status === "FAILED"
    );

  const completed =
    successfulItems.length +
    failedItems.length;

  const progress =
    items.length === 0
      ? 0
      : Math.round(
          (completed /
            items.length) *
            100
        );

  const availableSchools =
    options.schools.filter(
      (school) =>
        !stateId ||
        school.stateId === stateId
    );

  const printBatches =
    chunkItems(
      successfulItems,
      BULK_ID_CARD_LIMITS
        .MAX_CARDS_PER_PDF
    );

  const allPageSelected =
    candidates.data.length > 0 &&
    candidates.data.every(
      (candidate) =>
        Boolean(
          selected[
            candidate.participantId
          ]
        )
    );

  async function loadCandidates(
    page = 1
  ) {
    if (busyRef.current) return;

    busyRef.current = true;

    setLoading(true);

    setError(null);

    try {
      const result =
        await listBulkIdCardCandidatesAction(
          {
            stateId:
              stateId || undefined,

            schoolId:
              schoolId || undefined,

            editionId:
              editionId || undefined,

            search:
              search.trim() ||
              undefined,

            page,

            pageSize:
              BULK_ID_CARD_LIMITS
                .DEFAULT_PAGE_SIZE,
          }
        );

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      setCandidates(
        result.data
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to load participants."
      );
    } finally {
      setLoading(false);

      busyRef.current = false;
    }
  }

  function toggleParticipant(
    candidate: BulkIdCardCandidate
  ) {
    if (busyRef.current) return;

    if (
      !selected[
        candidate.participantId
      ] &&
      selectedRows.length >=
        BULK_ID_CARD_LIMITS
          .MAX_SELECTION
    ) {
      toast.error(
        "Maximum selection is 100 participants."
      );

      return;
    }

    setSelected((current) => {
      const next = {
        ...current,
      };

      if (
        next[
          candidate.participantId
        ]
      ) {
        delete next[
          candidate.participantId
        ];
      } else {
        next[
          candidate.participantId
        ] = candidate;
      }

      return next;
    });
  }

  function toggleCurrentPage() {
    if (busyRef.current) return;

    setSelected((current) => {
      const next = {
        ...current,
      };

      if (allPageSelected) {
        for (
          const candidate
          of candidates.data
        ) {
          delete next[
            candidate.participantId
          ];
        }

        return next;
      }

      for (
        const candidate
        of candidates.data
      ) {
        if (
          Object.keys(next).length >=
          BULK_ID_CARD_LIMITS
            .MAX_SELECTION
        ) {
          break;
        }

        next[
          candidate.participantId
        ] = candidate;
      }

      return next;
    });
  }

  function updateItem(
    participantId: string,
    update: Partial<BulkIdCardItem>
  ) {
    setItems((current) =>
      current.map((item) =>
        item.participantId ===
        participantId
          ? {
              ...item,
              ...update,
            }
          : item
      )
    );
  }

  async function processItem(
    item: BulkIdCardItem
  ): Promise<boolean> {
    updateItem(
      item.participantId,
      {
        status: "PROCESSING",

        error: undefined,
      }
    );

    try {
      const result =
        await issueParticipantIdCardAction(
          {
            participantId:
              item.participantId,

            requestId:
              item.requestId,
          }
        );

      if (!result.success) {
        updateItem(
          item.participantId,
          {
            status: "FAILED",

            error: result.error,
          }
        );

        return false;
      }

      updateItem(
        item.participantId,
        {
          status:
            result.data.reused
              ? "EXISTING"
              : "ISSUED",

          cardId:
            result.data.cardId,

          cardNumber:
            result.data.cardNumber,

          error: undefined,
        }
      );

      return true;
    } catch {
      updateItem(
        item.participantId,
        {
          status: "FAILED",

          error:
            "The issuance request could not be completed.",
        }
      );

      return false;
    }
  }

  async function runIssuance(
    retry = false
  ) {
    if (busyRef.current) return;

    const queue:
      BulkIdCardItem[] =
      retry
        ? failedItems
        : selectedRows.map(
            (candidate) => ({
              participantId:
                candidate.participantId,

              participantName:
                candidate.participantName,

              registrationId:
                candidate.registrationId,

              requestId:
                crypto.randomUUID(),

              status: "PENDING",
            })
          );

    if (queue.length === 0) {
      toast.error(
        "Select participants first."
      );

      return;
    }

    if (
      queue.length >
      BULK_ID_CARD_LIMITS
        .MAX_SELECTION
    ) {
      toast.error(
        "Selection exceeds the allowed limit."
      );

      return;
    }

    if (
      !window.confirm(
        `Process ${queue.length} participant ID card(s)? Existing active cards will be reused.`
      )
    ) {
      return;
    }

    busyRef.current = true;

    setIssuing(true);

    setError(null);

    if (!retry) {
      setItems(queue);
    }

    let successes = 0;

    let failures = 0;

    try {
      const groups =
        chunkItems(
          queue,

          BULK_ID_CARD_LIMITS
            .ISSUANCE_CONCURRENCY
        );

      for (const group of groups) {
        const results =
          await Promise.all(
            group.map(
              processItem
            )
          );

        successes += results.filter(
          Boolean
        ).length;

        failures += results.filter(
          (value) => !value
        ).length;
      }

      if (failures === 0) {
        toast.success(
          `${successes} card(s) ready for printing.`
        );
      } else {
        toast.warning(
          `${successes} successful, ${failures} failed.`
        );
      }
    } finally {
      setIssuing(false);

      busyRef.current = false;
    }
  }

  async function downloadBatch(
    batch: BulkIdCardItem[],
    batchIndex: number
  ) {
    if (busyRef.current) return;

    busyRef.current = true;

    setDownloadingBatch(
      batchIndex
    );

    setError(null);

    let objectUrl:
      string | null = null;

    try {
      const cardIds = batch.map(
        (item) => item.cardId
      );

      if (
        cardIds.some(
          (id) => !id
        )
      ) {
        throw new Error(
          "Some cards are unavailable."
        );
      }

      const response =
        await fetch(
          BULK_ID_CARD_LIMITS
            .PRINT_ENDPOINT,
          {
            method: "POST",

            credentials:
              "same-origin",

            cache: "no-store",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              cardIds,

              format,
            }),
          }
        );

      if (!response.ok) {
        const result =
          await response.json()
            .catch(() => null);

        throw new Error(
          typeof result?.error ===
            "string"
            ? result.error
            : "Bulk PDF generation failed."
        );
      }

      if (
        !response.headers
          .get("content-type")
          ?.startsWith(
            "application/pdf"
          )
      ) {
        throw new Error(
          "Invalid PDF response."
        );
      }

      const blob =
        await response.blob();

      if (
        blob.size === 0 ||
        blob.size >
          BULK_ID_CARD_LIMITS
            .MAX_PDF_BYTES
      ) {
        throw new Error(
          "Invalid PDF file size."
        );
      }

      objectUrl =
        URL.createObjectURL(blob);

      const anchor =
        document.createElement("a");

      anchor.href =
        objectUrl;

      anchor.download =
        createBulkIdCardFileName(
          format,

          batchIndex + 1
        );

      document.body.appendChild(
        anchor
      );

      anchor.click();

      anchor.remove();

      const url = objectUrl;

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 60_000);

      objectUrl = null;

      toast.success(
        `Batch ${batchIndex + 1} prepared for download.`
      );
    } catch (cause) {
      const message =
        cause instanceof Error
          ? cause.message
          : "Bulk download failed.";

      setError(message);

      toast.error(message);
    } finally {
      if (objectUrl) {
        URL.revokeObjectURL(
          objectUrl
        );
      }

      setDownloadingBatch(null);

      busyRef.current = false;
    }
  }

  const selectClass =
    "h-10 w-full rounded-md border bg-background px-3 text-sm";

  return (
    <div className="space-y-6">
      {/* Summary cards */}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label:
              "Verified candidates",

            value:
              candidates.total,
          },

          {
            label: "Selected",

            value:
              selectedRows.length,
          },

          {
            label: "Cards ready",

            value:
              successfulItems.length,
          },

          {
            label: "Failed",

            value:
              failedItems.length,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border bg-card p-5"
          >
            <p className="text-sm text-muted-foreground">
              {stat.label}
            </p>

            <p className="mt-2 text-3xl font-semibold">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}

      <div className="space-y-4 rounded-xl border bg-card p-4">
        <h2 className="font-semibold">
          Participant filters
        </h2>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <label className="space-y-2">
            <span className="text-sm font-medium">
              Edition
            </span>

            <select
              className={selectClass}
              value={editionId}
              disabled={busy}
              onChange={(event) =>
                setEditionId(
                  event.target.value
                )
              }
            >
              <option value="">
                All editions
              </option>

              {options.editions.map(
                (edition) => (
                  <option
                    key={edition.id}
                    value={edition.id}
                  >
                    {edition.name}
                  </option>
                )
              )}
            </select>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-medium">
              State
            </span>

            <select
              className={selectClass}
              value={stateId}
              disabled={
                busy ||
                Boolean(
                  options
                    .restrictedStateId
                )
              }
              onChange={(event) => {
                setStateId(
                  event.target.value
                );

                setSchoolId("");
              }}
            >
              <option value="">
                All states
              </option>

              {options.states.map(
                (state) => (
                  <option
                    key={state.id}
                    value={state.id}
                  >
                    {state.name}
                  </option>
                )
              )}
            </select>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-medium">
              School
            </span>

            <select
              className={selectClass}
              value={schoolId}
              disabled={busy}
              onChange={(event) =>
                setSchoolId(
                  event.target.value
                )
              }
            >
              <option value="">
                All schools
              </option>

              {availableSchools.map(
                (school) => (
                  <option
                    key={school.id}
                    value={school.id}
                  >
                    {school.name}
                  </option>
                )
              )}
            </select>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-medium">
              Search
            </span>

            <Input
              value={search}
              disabled={busy}
              maxLength={100}
              placeholder="Name or registration ID"
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
            />
          </label>
        </div>

        <Button
          disabled={busy}
          onClick={() => {
            void loadCandidates(1);
          }}
        >
          {loading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Search className="mr-2 h-4 w-4" />
          )}

          Apply filters
        </Button>

        <p className="text-xs text-muted-foreground">
          Verified participants are
          candidates only. Full eligibility
          is checked before card issuance.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex gap-2 rounded-lg border border-destructive/30 p-4 text-sm text-destructive"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />

          {error}
        </div>
      )}

      {/* Participant selection */}

      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div>
            <h2 className="font-semibold">
              Select participants
            </h2>

            <p className="text-sm text-muted-foreground">
              {selectedRows.length} of
              {" "}
              {BULK_ID_CARD_LIMITS.MAX_SELECTION}
              {" "}
              selected
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            disabled={
              busy ||
              selectedRows.length === 0
            }
            onClick={() =>
              setSelected({})
            }
          >
            Clear selection
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-3">
                  <input
                    type="checkbox"
                    aria-label="Select current page"
                    checked={allPageSelected}
                    disabled={busy}
                    onChange={
                      toggleCurrentPage
                    }
                  />
                </th>

                <th className="p-3">
                  Participant
                </th>

                <th className="p-3">
                  School
                </th>

                <th className="p-3">
                  State
                </th>

                <th className="p-3">
                  Verification
                </th>
              </tr>
            </thead>

            <tbody>
              {candidates.data.map(
                (candidate) => (
                  <tr
                    key={
                      candidate
                        .participantId
                    }
                    className="border-t"
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        aria-label={
                          `Select ${candidate.participantName}`
                        }
                        checked={
                          Boolean(
                            selected[
                              candidate
                                .participantId
                            ]
                          )
                        }
                        disabled={busy}
                        onChange={() =>
                          toggleParticipant(
                            candidate
                          )
                        }
                      />
                    </td>

                    <td className="p-3">
                      <p className="font-medium">
                        {
                          candidate
                            .participantName
                        }
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {
                          candidate
                            .registrationId
                        }
                      </p>
                    </td>

                    <td className="p-3">
                      {
                        candidate
                          .schoolName
                      }
                    </td>

                    <td className="p-3">
                      {
                        candidate
                          .stateName
                      }
                    </td>

                    <td className="p-3">
                      <span className="font-medium text-green-600">
                        Verified
                      </span>
                    </td>
                  </tr>
                )
              )}

              {candidates.data.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="p-10 text-center text-muted-foreground"
                  >
                    No verified participants found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between gap-3 border-t p-4">
          <Button
            variant="outline"
            size="sm"
            disabled={
              busy ||
              candidates.page <= 1
            }
            onClick={() => {
              void loadCandidates(
                candidates.page - 1
              );
            }}
          >
            Previous
          </Button>

          <p className="text-sm text-muted-foreground">
            Page {candidates.page}
            {" "}of{" "}
            {Math.max(
              1,
              candidates.totalPages
            )}
          </p>

          <Button
            variant="outline"
            size="sm"
            disabled={
              busy ||
              candidates.page >=
                candidates.totalPages
            }
            onClick={() => {
              void loadCandidates(
                candidates.page + 1
              );
            }}
          >
            Next
          </Button>
        </div>
      </div>

      {/* Selection review */}

      {selectedRows.length > 0 && (
        <div className="space-y-3 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">
            Review selection
          </h2>

          <div className="max-h-48 space-y-2 overflow-y-auto">
            {selectedRows.map(
              (candidate) => (
                <div
                  key={
                    candidate
                      .participantId
                  }
                  className="flex items-center justify-between gap-3 rounded-md border p-2"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {
                        candidate
                          .participantName
                      }
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {
                        candidate
                          .registrationId
                      }
                      {" · "}
                      {
                        candidate
                          .stateName
                      }
                    </p>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      toggleParticipant(
                        candidate
                      )
                    }
                  >
                    Remove
                  </Button>
                </div>
              )
            )}
          </div>

          <Button
            disabled={busy}
            onClick={() => {
              void runIssuance();
            }}
          >
            {issuing ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <CreditCard className="mr-2 h-4 w-4" />
            )}

            Issue or retrieve
            {" "}
            {selectedRows.length}
            {" "}cards
          </Button>
        </div>
      )}

      {/* Issuance results */}

      {items.length > 0 && (
        <div className="space-y-4 rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">
              Issuance progress
            </h2>

            <span className="text-sm font-medium">
              {progress}%
            </span>
          </div>

          <progress
            value={completed}
            max={items.length}
            className="h-2 w-full accent-green-600"
          />

          <p className="text-sm text-muted-foreground">
            {completed} of
            {" "}
            {items.length}
            {" "}processed
          </p>

          <div className="max-h-80 space-y-2 overflow-y-auto">
            {items.map((item) => (
              <div
                key={
                  item.participantId
                }
                className="flex items-start gap-3 rounded-lg border p-3"
              >
                {item.status ===
                  "PROCESSING" ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : item.status ===
                  "FAILED" ? (
                  <AlertCircle className="h-5 w-5 text-destructive" />
                ) : item.status ===
                    "ISSUED" ||
                  item.status ===
                    "EXISTING" ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <CreditCard className="h-5 w-5 text-muted-foreground" />
                )}

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {
                      item.participantName
                    }
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {
                      item.registrationId
                    }
                  </p>

                  {item.cardNumber && (
                    <p className="mt-1 break-all font-mono text-xs">
                      {item.cardNumber}
                    </p>
                  )}

                  {item.error && (
                    <p className="mt-1 text-xs text-destructive">
                      {item.error}
                    </p>
                  )}
                </div>

                <span className="text-xs font-medium">
                  {item.status}
                </span>
              </div>
            ))}
          </div>

          {failedItems.length > 0 && (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                void runIssuance(true);
              }}
            >
              <RefreshCw className="mr-2 h-4 w-4" />

              Retry failed participants
              {" "}
              ({failedItems.length})
            </Button>
          )}
        </div>
      )}

      {/* Bulk printing */}

      {successfulItems.length > 0 && (
        <div className="space-y-4 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">
            Download printable cards
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            {(
              ["A4", "CR80"] as const
            ).map((item) => (
              <label
                key={item}
                className="flex items-start gap-3 rounded-lg border p-3"
              >
                <input
                  type="radio"
                  name="bulk-print-format"
                  checked={
                    format === item
                  }
                  disabled={busy}
                  onChange={() =>
                    setFormat(item)
                  }
                  className="mt-1 accent-green-600"
                />

                <div>
                  <p className="text-sm font-medium">
                    {item}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {item === "A4"
                      ? "Eight cards per sheet"
                      : "Individual front and back pages"}
                  </p>
                </div>
              </label>
            ))}
          </div>

          <div className="rounded-lg bg-muted/50 p-3 text-sm">
            <p>
              Cards ready:
              {" "}
              {successfulItems.length}
            </p>

            <p>
              PDF batches:
              {" "}
              {printBatches.length}
            </p>

            <p>
              Total PDF pages:
              {" "}
              {getBulkPrintPageCount(
                successfulItems.length,
                format
              )}
            </p>
          </div>

          <div className="space-y-2">
            {printBatches.map(
              (batch, index) => (
                <div
                  key={index}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                >
                  <div>
                    <p className="text-sm font-medium">
                      Batch {index + 1}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {batch.length}
                      {" "}cards ·{" "}
                      {getBulkPrintPageCount(
                        batch.length,
                        format
                      )}
                      {" "}pages
                    </p>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => {
                      void downloadBatch(
                        batch,
                        index
                      );
                    }}
                  >
                    {downloadingBatch ===
                      index ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="mr-2 h-4 w-4" />
                    )}

                    Download PDF
                  </Button>
                </div>
              )
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Print at actual size (100%).
            For A4 duplex printing, use
            portrait orientation and
            long-edge flipping. Test
            alignment before mass printing.
          </p>
        </div>
      )}
    </div>
  );
}