"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ShieldCheck,
  ShieldX,
  ScanQrCode,
  Loader2,
  Clock3,
  AlertTriangle,
  LockKeyhole,
  RefreshCw,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  PUBLIC_VERIFICATION_CONFIG,
  PUBLIC_VERIFICATION_MESSAGES,
} from "../constants/public-verification.constants";

import {
  publicVerificationResponseSchema,
} from "../schemas/public-verification.schema";

import {
  extractPublicVerificationToken,
} from "../utils/public-verification-token";

import type {
  PublicVerificationResponse,
  PublicVerificationViewState,
} from "../types/public-verification.types";

function formatCheckedAt(
  value?: string
): string | null {
  if (!value) return null;

  const date = new Date(value);

  if (
    Number.isNaN(date.getTime())
  ) {
    return null;
  }

  return new Intl.DateTimeFormat(
    "en-NG",
    {
      dateStyle: "medium",

      timeStyle: "medium",

      timeZone: "Africa/Lagos",
    }
  ).format(date);
}

export function PublicCardVerification() {
  const [view, setView] =
    useState<PublicVerificationViewState>(
      "INITIALIZING"
    );

  const [result, setResult] =
    useState<PublicVerificationResponse | null>(
      null
    );

  const [retryUntil, setRetryUntil] =
    useState(0);

  const [remaining, setRemaining] =
    useState(0);

  const tokenRef =
    useRef<string | null>(null);

  const [hasToken, setHasToken] =
    useState(false);

  const controllerRef =
    useRef<AbortController | null>(
      null
    );

  const verify = useCallback(
    async (token: string) => {
      controllerRef.current?.abort();

      const controller =
        new AbortController();

      controllerRef.current =
        controller;

      setView("CHECKING");

      setResult(null);

      setRetryUntil(0);

      setRemaining(0);

      let timedOut = false;

      const timeout =
        window.setTimeout(
          () => {
            timedOut = true;

            controller.abort();
          },

          PUBLIC_VERIFICATION_CONFIG
            .REQUEST_TIMEOUT_MS
        );

      try {
        const response =
          await fetch(
            PUBLIC_VERIFICATION_CONFIG
              .ENDPOINT,

            {
              method: "POST",

              credentials: "omit",

              cache: "no-store",

              redirect: "error",

              referrerPolicy:
                "no-referrer",

              headers: {
                "Content-Type":
                  "application/json",
              },

              body: JSON.stringify({
                token,
              }),

              signal:
                controller.signal,
            }
          );

        const body: unknown =
          await response.json();

        const parsed =
          publicVerificationResponseSchema.safeParse(
            body
          );

        if (!parsed.success) {
          throw new Error(
            "Invalid verification response."
          );
        }

        if (
          controllerRef.current !==
          controller
        ) {
          return;
        }

        const data =
          parsed.data;

        if (
          response.status === 429 &&
          data.status ===
          "RATE_LIMITED"
        ) {
          const seconds =
            data.retryAfter ??
            PUBLIC_VERIFICATION_CONFIG
              .DEFAULT_RETRY_AFTER_SECONDS;

          setRetryUntil(
            Date.now() +
            seconds * 1000
          );

          setRemaining(seconds);

          setResult(data);

          setView(
            "RATE_LIMITED"
          );

          return;
        }

        if (!response.ok) {
          throw new Error(
            "Verification service unavailable."
          );
        }

        if (
          data.status !== "VALID" &&
          data.status !== "INVALID"
        ) {
          throw new Error(
            "Unexpected verification status."
          );
        }

        setResult(data);

        setView(data.status);
      } catch {
        if (
          controllerRef.current !==
          controller
        ) {
          return;
        }

        if (
          controller.signal.aborted &&
          !timedOut
        ) {
          return;
        }

        setResult({
          status: "UNAVAILABLE",

          valid: false,

          message:
            PUBLIC_VERIFICATION_MESSAGES
              .UNAVAILABLE,
        });

        setView("UNAVAILABLE");
      } finally {
        window.clearTimeout(
          timeout
        );

        if (
          controllerRef.current ===
          controller
        ) {
          controllerRef.current =
            null;
        }
      }
    },
    []
  );

  useEffect(() => {
    function initialize() {
      controllerRef.current?.abort();

      controllerRef.current = null;

      const extracted =
        extractPublicVerificationToken(
          window.location.hash
        );

      // Remove the credential from the visible URL.

      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname
      );

      tokenRef.current =
        extracted.status === "READY"
          ? extracted.token
          : null;

      setHasToken(
        extracted.status === "READY"
      );

      setResult(null);

      setRetryUntil(0);

      setRemaining(0);

      if (extracted.status === "READY") {
        void verify(extracted.token);
      } else {
        setView(extracted.status);
      }
    }

    const timer = window.setTimeout(
      initialize,
      0
    );

    window.addEventListener(
      "hashchange",
      initialize
    );

    return () => {
      window.clearTimeout(timer);

      window.removeEventListener(
        "hashchange",
        initialize
      );

      controllerRef.current?.abort();

      controllerRef.current = null;
    };
  }, [verify]);

  useEffect(() => {
    if (!retryUntil) return;

    function updateRemaining() {
      setRemaining(
        Math.max(
          0,

          Math.ceil(
            (
              retryUntil -
              Date.now()
            ) / 1000
          )
        )
      );
    }

    updateRemaining();

    const timer =
      window.setInterval(
        updateRemaining,

        1000
      );

    return () => {
      window.clearInterval(
        timer
      );
    };
  }, [retryUntil]);

  function retryVerification() {
    if (
      !tokenRef.current ||
      remaining > 0 ||
      view === "CHECKING"
    ) {
      return;
    }

    void verify(
      tokenRef.current
    );
  }

  const checking =
    view === "INITIALIZING" ||
    view === "CHECKING";

  const checkedAt =
    formatCheckedAt(
      result?.checkedAt
    );

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-100 px-4 py-10 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="w-full max-w-md space-y-5">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">

          {/* Championship branding */}

          <header className="bg-green-950 px-6 py-8 text-center text-white">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-white/10">
              <ShieldCheck className="h-9 w-9" />
            </div>

            <h1 className="text-xl font-bold">
              National Principal Cup
            </h1>

            <p className="mt-2 text-sm text-green-100">
              Official Participant ID Verification
            </p>
          </header>

          {/* Verification status */}

          <div
            aria-live="polite"
            aria-busy={checking}
            className="space-y-5 px-6 py-9 text-center"
          >
            {checking && (
              <>
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                  <Loader2 className="h-10 w-10 animate-spin text-green-700 dark:text-green-400" />
                </div>

                <h2 className="text-2xl font-bold">
                  Verifying ID Card
                </h2>

                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Checking the current
                  validity of this card.
                  Please wait.
                </p>
              </>
            )}

            {view === "VALID" && (
              <>
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-950">
                  <ShieldCheck className="h-11 w-11 text-green-700 dark:text-green-400" />
                </div>

                <h2 className="text-2xl font-bold text-green-700 dark:text-green-400">
                  Valid ID Card
                </h2>

                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {
                    PUBLIC_VERIFICATION_MESSAGES
                      .VALID
                  }
                </p>

                <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-left text-sm leading-relaxed text-green-950 dark:border-green-900 dark:bg-green-950/40 dark:text-green-100">
                  Compare the photograph
                  and details on the physical
                  card with the person
                  presenting it.

                  <p className="mt-2">
                    A valid QR credential
                    does not independently
                    prove the holder&apos;s
                    identity.
                  </p>
                </div>
              </>
            )}

            {view === "INVALID" && (
              <>
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100 dark:bg-red-950">
                  <ShieldX className="h-11 w-11 text-red-700 dark:text-red-400" />
                </div>

                <h2 className="text-2xl font-bold text-red-700 dark:text-red-400">
                  Card Not Verified
                </h2>

                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {
                    PUBLIC_VERIFICATION_MESSAGES
                      .INVALID
                  }
                </p>

                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Contact an authorized
                  championship official
                  for assistance.
                </p>
              </>
            )}

            {view === "MISSING_TOKEN" && (
              <>
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                  <ScanQrCode className="h-10 w-10 text-slate-600 dark:text-slate-300" />
                </div>

                <h2 className="text-2xl font-bold">
                  Scan an ID Card
                </h2>

                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {
                    PUBLIC_VERIFICATION_MESSAGES
                      .MISSING_TOKEN
                  }
                </p>

                <div className="rounded-lg border p-4 text-left text-sm">
                  <p className="mb-2 font-semibold">
                    How to verify a card
                  </p>

                  <ol className="list-decimal space-y-2 pl-5 text-slate-600 dark:text-slate-400">
                    <li>
                      Open your smartphone
                      camera.
                    </li>

                    <li>
                      Point it at the QR
                      code on the card.
                    </li>

                    <li>
                      Open the displayed
                      verification link.
                    </li>
                  </ol>
                </div>
              </>
            )}

            {view === "RATE_LIMITED" && (
              <>
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950">
                  <Clock3 className="h-10 w-10 text-amber-700 dark:text-amber-400" />
                </div>

                <h2 className="text-2xl font-bold">
                  Too Many Requests
                </h2>

                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {
                    PUBLIC_VERIFICATION_MESSAGES
                      .RATE_LIMITED
                  }
                </p>

                {remaining > 0 && (
                  <p className="text-3xl font-bold tabular-nums">
                    {remaining}s
                  </p>
                )}
              </>
            )}

            {view === "UNAVAILABLE" && (
              <>
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950">
                  <AlertTriangle className="h-10 w-10 text-amber-700 dark:text-amber-400" />
                </div>

                <h2 className="text-2xl font-bold">
                  Temporarily Unavailable
                </h2>

                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {
                    PUBLIC_VERIFICATION_MESSAGES
                      .UNAVAILABLE
                  }
                </p>
              </>
            )}

            {checkedAt && (
              <div className="border-t pt-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Last checked
                </p>

                <p className="mt-1 text-sm font-medium">
                  {checkedAt} WAT
                </p>
              </div>
            )}

            {!checking &&
              view !== "MISSING_TOKEN" &&
              hasToken && (
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={remaining > 0}
                  onClick={
                    retryVerification
                  }
                >
                  <RefreshCw className="mr-2 h-4 w-4" />

                  {remaining > 0
                    ? `Try again in ${remaining}s`
                    : "Verify again"}
                </Button>
              )}

            {!checking &&
              view !== "MISSING_TOKEN" && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  To verify another card,
                  scan its QR code using
                  your smartphone camera.
                </p>
              )}
          </div>

          {/* Privacy footer */}

          <footer className="border-t border-slate-200 bg-slate-50 px-6 py-5 text-center dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
              <LockKeyhole className="h-3.5 w-3.5" />

              Secure NPCMS Verification
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Participant personal
              information is not
              disclosed through this
              public verification service.
            </p>
          </footer>
        </section>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          National Principal Cup
          Management System
        </p>
      </div>
    </main>
  );
}