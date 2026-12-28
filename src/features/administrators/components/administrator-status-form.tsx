"use client";

import {
  useRef,
  useState,
} from "react";

import type {
  FormEvent,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  AlertTriangle,
  ShieldCheck,
  ShieldOff,
  Loader2,
} from "lucide-react";

import {
  toast,
} from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  Label,
} from "@/components/ui/label";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  changeAdministratorAccountStatusAction,
} from "../actions/administrator-status.actions";

import {
  administratorStatusChangeRequestSchema,
} from "../schemas/administrator-status.schema";

import {
  ADMINISTRATOR_STATUS_LIMITS,
  ADMINISTRATOR_STATUS_MESSAGES,
  ADMINISTRATOR_ACTIVATION_REASONS,
  ADMINISTRATOR_DEACTIVATION_REASONS,
} from "../constants/administrator-status.constants";

import type {
  AdministratorAccountStatusDetails,
} from "../types/administrator-status.types";


interface Props {
  account: AdministratorAccountStatusDetails;
}


export function AdministratorStatusForm({
  account,
}: Props) {

  const router =
    useRouter();

  const [reason, setReason] =
    useState("");

  const [confirmed, setConfirmed] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [saved, setSaved] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const requestRef =
    useRef<string | null>(null);

  const busyRef =
    useRef(false);


  const accountActive =
    account.profileActive &&
    account.membershipActive;

  const nextActive =
    !accountActive;

  const inconsistentStatus =
    account.profileActive !==
    account.membershipActive;


  const blockedMessage =
    inconsistentStatus

      ? ADMINISTRATOR_STATUS_MESSAGES
          .INCONSISTENT_STATUS

      : account.hasUnresolvedInvitation

        ? ADMINISTRATOR_STATUS_MESSAGES
            .PENDING_INVITATION

        : nextActive && !account.canActivate

          ? ADMINISTRATOR_STATUS_MESSAGES
              .ACTIVATION_BLOCKED

          : null;


  const reasons =
    nextActive

      ? ADMINISTRATOR_ACTIVATION_REASONS

      : ADMINISTRATOR_DEACTIVATION_REASONS;


  const canSubmit =
    !blockedMessage &&

    !submitting &&

    !saved &&

    confirmed &&

    reason.trim().length > 0;


  function updateReason(value: string) {

    requestRef.current = null;

    setReason(value);

    setConfirmed(false);

    setError(null);
  }


  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (
      busyRef.current ||
      !canSubmit
    ) {
      return;
    }

    const requestId =
      requestRef.current ??
      crypto.randomUUID();

    requestRef.current =
      requestId;

    const parsed =
      administratorStatusChangeRequestSchema
        .safeParse({

          requestId,

          userId:
            account.userId,

          active:
            nextActive,

          expectedStatusVersion:
            account.statusVersion,

          expectedAssignmentVersion:
            account.assignmentVersion,

          reason,

        });

    if (!parsed.success) {

      setError(
        parsed.error.issues[0]?.message ??
          "Invalid account status request."
      );

      return;
    }

    busyRef.current = true;

    setSubmitting(true);

    setError(null);

    try {

      const result =
        await changeAdministratorAccountStatusAction(
          parsed.data
        );

      if (!result.success) {

        setError(result.error);

        toast.error(result.error);

        return;
      }

      setSaved(true);

      toast.success(

        nextActive

          ? ADMINISTRATOR_STATUS_MESSAGES
              .ACTIVATED

          : ADMINISTRATOR_STATUS_MESSAGES
              .DEACTIVATED

      );

      router.refresh();

    } catch {

      setError(
        "Unable to confirm the result. Retry without changing the request details."
      );

    } finally {

      busyRef.current = false;

      setSubmitting(false);

    }
  }


  return (

    <Card>

      <CardHeader>

        <CardTitle className="flex items-center gap-2">

          {nextActive ? (

            <ShieldCheck className="size-5 text-green-600" />

          ) : (

            <ShieldOff className="size-5 text-destructive" />

          )}

          {
            nextActive

              ? "Activate administrator"

              : "Deactivate administrator"
          }

        </CardTitle>

        <CardDescription>

          Manage administrative access for
          {" "}
          {account.fullName}.

        </CardDescription>

      </CardHeader>


      <CardContent className="space-y-5">

        {blockedMessage && (

          <div
            role="alert"
            className="flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm"
          >

            <AlertTriangle className="size-5 shrink-0 text-amber-600" />

            <p>{blockedMessage}</p>

          </div>

        )}


        <div className="rounded-lg border bg-muted/30 p-4">

          <p className="text-xs text-muted-foreground">

            Current account status

          </p>

          <p className="mt-1 text-lg font-semibold">

            {
              inconsistentStatus

                ? "Inconsistent"

                : accountActive

                  ? "Active"

                  : "Inactive"
            }

          </p>

        </div>


        <div className="flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">

          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />

          <div className="space-y-2">

            <p className="text-sm font-medium">

              {
                nextActive

                  ? "Administrative access will be restored"

                  : "Administrative access will be removed"
              }

            </p>

            <p className="text-xs text-muted-foreground">

              {
                nextActive

                  ? "This account will regain access according to its current role and assigned state."

                  : "This account will no longer be authorized to perform new protected administrative operations. Existing records and activity history will be retained."
              }

            </p>

          </div>

        </div>


        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >

          <fieldset

            disabled={
              Boolean(blockedMessage) ||
              submitting ||
              saved
            }

            className="space-y-5"

          >

            <div className="space-y-2">

              <Label htmlFor="status-reason-preset">

                Suggested reason

              </Label>

              <select

                id="status-reason-preset"

                value={
                  reasons.some(
                    (item) => item === reason
                  )

                    ? reason

                    : ""
                }

                className="h-10 w-full rounded-md border bg-background px-3 text-sm"

                onChange={(event) =>

                  updateReason(
                    event.target.value
                  )

                }

              >

                <option value="">

                  Select or enter a reason

                </option>

                {reasons.map((item) => (

                  <option
                    key={item}
                    value={item}
                  >

                    {item}

                  </option>

                ))}

              </select>

            </div>


            <div className="space-y-2">

              <Label htmlFor="status-change-reason">

                Reason for status change

              </Label>

              <textarea

                id="status-change-reason"

                value={reason}

                required

                rows={4}

                maxLength={
                  ADMINISTRATOR_STATUS_LIMITS
                    .MAX_REASON_LENGTH
                }

                placeholder="Provide the reason for this account status change."

                className="w-full resize-y rounded-md border bg-background p-3 text-sm"

                onChange={(event) =>

                  updateReason(
                    event.target.value
                  )

                }

              />

              <p className="text-right text-xs text-muted-foreground">

                {reason.length}/
                {
                  ADMINISTRATOR_STATUS_LIMITS
                    .MAX_REASON_LENGTH
                }

              </p>

            </div>


            <label className="flex items-start gap-3 rounded-lg border p-4 text-sm">

              <input

                type="checkbox"

                checked={confirmed}

                className="mt-1 size-4 accent-green-600"

                onChange={(event) =>

                  setConfirmed(
                    event.target.checked
                  )

                }

              />

              <span>

                I confirm that this account status
                change is authorized and the reason
                provided is correct.

              </span>

            </label>

          </fieldset>


          {error && (

            <div
              role="alert"
              className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
            >

              <p>{error}</p>

              <Button

                type="button"

                variant="outline"

                disabled={submitting}

                onClick={() =>
                  router.refresh()
                }

              >

                Refresh account

              </Button>

            </div>

          )}


          {saved && (

            <p
              role="status"
              className="text-sm text-green-600"
            >

              Account status updated.
              Refreshing administrator details.

            </p>

          )}


          <Button

            type="submit"

            disabled={!canSubmit}

            variant={
              nextActive
                ? "default"
                : "destructive"
            }

            className="w-full sm:w-auto"

          >

            {submitting ? (

              <Loader2 className="mr-2 size-4 animate-spin" />

            ) : nextActive ? (

              <ShieldCheck className="mr-2 size-4" />

            ) : (

              <ShieldOff className="mr-2 size-4" />

            )}

            {
              submitting

                ? "Updating account..."

                : nextActive

                  ? "Activate account"

                  : "Deactivate account"
            }

          </Button>

        </form>

      </CardContent>

    </Card>

  );
}