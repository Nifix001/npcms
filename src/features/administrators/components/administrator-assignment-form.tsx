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
  ArrowRight,
  Loader2,
  ShieldCheck,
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
  changeAdministratorAssignmentAction,
} from "../actions/administrator-assignment.actions";

import {
  administratorAssignmentRequestSchema,
} from "../schemas/administrator-assignment.schema";

import {
  ADMINISTRATOR_ROLE_LABELS,
} from "../constants/administrator-management.constants";

import {
  ADMINISTRATOR_ASSIGNMENT_LIMITS,
  ADMINISTRATOR_ASSIGNMENT_MESSAGES,
} from "../constants/administrator-assignment.constants";

import type {
  AdministratorAssignment,
  AdministratorAssignmentOptions,
} from "../types/administrator-assignment.types";

import type {
  AssignableAdministratorRole,
} from "../types/administrator-management.types";


interface Props {
  assignment: AdministratorAssignment;

  options: AdministratorAssignmentOptions;
}


export function AdministratorAssignmentForm({
  assignment,
  options,
}: Props) {
  const router = useRouter();

  const [role, setRole] =
    useState<AssignableAdministratorRole>(
      assignment.role
    );

  const [stateId, setStateId] =
    useState(
      assignment.stateId ?? ""
    );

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

  const destinationStateId =
    role === "STATE_ADMIN"
      ? stateId || null
      : null;

  const hasChanged =
    role !== assignment.role ||

    destinationStateId !==
      assignment.stateId;

  const destinationState =
    options.states.find(
      (state) =>
        state.id === stateId
    );

  const validDestination =
    options.roles.includes(role) &&

    (
      role === "NATIONAL_ADMIN" ||

      Boolean(destinationState)
    );

  const canSubmit =
    !assignment.hasPendingInvitation &&

    !submitting &&

    !saved &&

    confirmed &&

    hasChanged &&

    validDestination &&

    reason.trim().length > 0;

  function resetConfirmation() {
    requestRef.current = null;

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
      administratorAssignmentRequestSchema.safeParse({
        requestId,

        userId:
          assignment.userId,

        role,

        stateId:
          destinationStateId,

        expectedVersion:
          assignment.assignmentVersion,

        reason,
      });

    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ??
          "Invalid assignment details."
      );

      return;
    }

    busyRef.current = true;

    setSubmitting(true);

    setError(null);

    try {
      const result =
        await changeAdministratorAssignmentAction(
          parsed.data
        );

      if (!result.success) {
        setError(
          result.error
        );

        toast.error(
          result.error
        );

        return;
      }

      setSaved(true);

      toast.success(
        ADMINISTRATOR_ASSIGNMENT_MESSAGES
          .SUCCESS
      );

      router.refresh();

    } catch {
      setError(
        "Unable to confirm the result. Retry without changing the assignment details."
      );

    } finally {
      busyRef.current = false;

      setSubmitting(false);
    }
  }

  const currentScope =
    assignment.stateName ??
    "National jurisdiction";

  const destinationScope =
    role === "NATIONAL_ADMIN"
      ? "National jurisdiction"
      : destinationState?.name ??
        "Select a state";

  const currentStateAvailable =
    options.states.some(
      (state) =>
        state.id === assignment.stateId
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Change administrator assignment
        </CardTitle>

        <CardDescription>
          Update the role or state jurisdiction of
          {" "}
          {assignment.fullName}.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {assignment.hasPendingInvitation && (
          <div
            role="alert"
            className="flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm"
          >
            <AlertTriangle className="size-5 shrink-0 text-amber-600" />

            {
              ADMINISTRATOR_ASSIGNMENT_MESSAGES
                .PENDING_INVITATION
            }
          </div>
        )}

        <div className="grid gap-4 rounded-lg border bg-muted/30 p-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">
              Current assignment
            </p>

            <p className="font-medium">
              {
                ADMINISTRATOR_ROLE_LABELS[
                  assignment.role
                ]
              }
            </p>

            <p className="text-sm">
              {currentScope}
            </p>
          </div>

          <ArrowRight className="size-5 text-muted-foreground" />

          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">
              Proposed assignment
            </p>

            <p className="font-medium">
              {
                ADMINISTRATOR_ROLE_LABELS[
                  role
                ]
              }
            </p>

            <p className="text-sm">
              {destinationScope}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          <fieldset
            disabled={
              submitting ||
              saved ||
              assignment.hasPendingInvitation
            }
            className="space-y-5"
          >
            <div className="space-y-2">
              <Label htmlFor="assignment-role">
                Administrator role
              </Label>

              <select
                id="assignment-role"
                value={role}
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                onChange={(event) => {
                  resetConfirmation();

                  setRole(
                    event.target.value as AssignableAdministratorRole
                  );

                  setStateId("");
                }}
              >
                {options.roles.map(
                  (availableRole) => (
                    <option
                      key={availableRole}
                      value={availableRole}
                    >
                      {
                        ADMINISTRATOR_ROLE_LABELS[
                          availableRole
                        ]
                      }
                    </option>
                  )
                )}
              </select>
            </div>

            {role === "STATE_ADMIN" && (
              <div className="space-y-2">
                <Label htmlFor="assignment-state">
                  Assigned state
                </Label>

                <select
                  id="assignment-state"
                  value={stateId}
                  required
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  onChange={(event) => {
                    resetConfirmation();

                    setStateId(
                      event.target.value
                    );
                  }}
                >
                  <option value="">
                    Select a state
                  </option>

                  {
                    assignment.stateId &&
                    !currentStateAvailable && (
                      <option
                        value={assignment.stateId}
                        disabled
                      >
                        {assignment.stateName}
                        {" "}(Inactive)
                      </option>
                    )
                  }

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
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="assignment-reason">
                Reason for change
              </Label>

              <textarea
                id="assignment-reason"
                value={reason}
                rows={4}
                required
                maxLength={
                  ADMINISTRATOR_ASSIGNMENT_LIMITS
                    .MAX_REASON_LENGTH
                }
                placeholder="Explain why this administrator is being reassigned."
                className="w-full resize-y rounded-md border bg-background p-3 text-sm"
                onChange={(event) => {
                  resetConfirmation();

                  setReason(
                    event.target.value
                  );
                }}
              />

              <p className="text-right text-xs text-muted-foreground">
                {reason.length}/
                {
                  ADMINISTRATOR_ASSIGNMENT_LIMITS
                    .MAX_REASON_LENGTH
                }
              </p>
            </div>

            <div className="flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />

              <div className="space-y-1">
                <p className="text-sm font-medium">
                  Access permissions will change
                </p>

                <p className="text-xs text-muted-foreground">
                  The new assignment determines which
                  state records and administrative
                  operations this account can access.
                  Existing participant and school
                  records will not be transferred.
                </p>
              </div>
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
                I confirm that the new role, state
                assignment and reason are correct.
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
                Refresh assignment
              </Button>
            </div>
          )}

          {saved && (
            <p
              role="status"
              className="text-sm text-green-600"
            >
              Assignment saved. Refreshing administrator details.
            </p>
          )}

          <Button
            type="submit"
            disabled={!canSubmit}
            className="w-full sm:w-auto"
          >
            {submitting ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <ShieldCheck className="mr-2 size-4" />
            )}

            {submitting
              ? "Saving assignment..."
              : "Save assignment changes"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}