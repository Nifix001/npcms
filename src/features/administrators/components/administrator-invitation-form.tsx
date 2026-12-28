"use client";

import {
  useRef,
  useState,
} from "react";

import type {
  FormEvent,
} from "react";

import {
  Mail,
  Loader2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import {
  toast,
} from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  Input,
} from "@/components/ui/input";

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
  inviteAdministratorAction,
} from "../actions/administrator-invitation.actions";

import {
  administratorInvitationSchema,
} from "../schemas/administrator-invitation.schema";

import {
  ADMINISTRATOR_ROLE_LABELS,
} from "../constants/administrator-management.constants";

import type {
  AdministratorInvitationOptions,
} from "../types/administrator-invitation.types";

import type {
  AssignableAdministratorRole,
} from "../types/administrator-management.types";

interface Props {
  options: AdministratorInvitationOptions;
}

export function AdministratorInvitationForm({
  options,
}: Props) {
  const [fullName, setFullName] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [role, setRole] =
    useState<AssignableAdministratorRole>(
      "STATE_ADMIN"
    );

  const [stateId, setStateId] =
    useState("");

  const [confirmed, setConfirmed] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState(false);

  const requestRef =
    useRef<string | null>(null);

  const busyRef =
    useRef(false);

  function resetRequest() {
    requestRef.current = null;

    setError(null);

    setConfirmed(false);
  }

  function resetForm() {
    setFullName("");

    setEmail("");

    setRole("STATE_ADMIN");

    setStateId("");

    setConfirmed(false);

    setError(null);

    setSuccess(false);

    requestRef.current = null;
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      busyRef.current ||
      !confirmed
    ) {
      return;
    }

    setError(null);

    const requestId =
      requestRef.current ??
      crypto.randomUUID();

    requestRef.current =
      requestId;

    const parsed =
      administratorInvitationSchema.safeParse({
        requestId,

        fullName,

        email,

        role,

        stateId:
          role === "STATE_ADMIN"
            ? stateId || null
            : null,
      });

    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ??
          "Check the invitation details."
      );

      return;
    }

    busyRef.current = true;

    setSubmitting(true);

    try {
      const result =
        await inviteAdministratorAction(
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

      setSuccess(true);

      toast.success(
        "Administrator invitation sent."
      );

    } catch {
      setError(
        "Unable to confirm the invitation result. Retry without changing the details."
      );

    } finally {
      busyRef.current = false;

      setSubmitting(false);
    }
  }

  const selectedState =
    options.states.find(
      (state) =>
        state.id === stateId
    );

  if (success) {
    return (
      <Card>
        <CardContent className="space-y-5 py-10 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-950">
            <CheckCircle2 className="size-8 text-green-600" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-semibold">
              Invitation sent
            </h2>

            <p className="text-sm text-muted-foreground">
              An administrator invitation has been sent to
              {" "}
              <strong>{email}</strong>.
            </p>
          </div>

          <div className="rounded-lg border bg-muted/40 p-4 text-left text-sm">
            <p>
              <strong>Name:</strong>{" "}
              {fullName}
            </p>

            <p>
              <strong>Role:</strong>{" "}
              {ADMINISTRATOR_ROLE_LABELS[role]}
            </p>

            {selectedState && (
              <p>
                <strong>State:</strong>{" "}
                {selectedState.name}
              </p>
            )}
          </div>

          <Button
            type="button"
            onClick={resetForm}
          >
            Invite another administrator
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="size-5" />

          Administrator invitation
        </CardTitle>

        <CardDescription>
          Send a secure invitation to a new NPCMS administrator.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          <fieldset
            disabled={submitting}
            className="space-y-5"
          >
            <div className="space-y-2">
              <Label htmlFor="administrator-name">
                Full name
              </Label>

              <Input
                id="administrator-name"
                value={fullName}
                placeholder="Enter full name"
                maxLength={150}
                required
                onChange={(event) => {
                  resetRequest();

                  setFullName(
                    event.target.value
                  );
                }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="administrator-email">
                Email address
              </Label>

              <Input
                id="administrator-email"
                type="email"
                value={email}
                placeholder="administrator@example.com"
                maxLength={254}
                required
                onChange={(event) => {
                  resetRequest();

                  setEmail(
                    event.target.value
                  );
                }}
              />

              <p className="text-xs text-muted-foreground">
                The administrator will receive an invitation at this address.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="administrator-role">
                Administrator role
              </Label>

              <select
                id="administrator-role"
                value={role}
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                onChange={(event) => {
                  const selectedRole =
                    event.target.value as AssignableAdministratorRole;

                  resetRequest();

                  setRole(
                    selectedRole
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
                <Label htmlFor="administrator-state">
                  Assigned state
                </Label>

                <select
                  id="administrator-state"
                  value={stateId}
                  required
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  onChange={(event) => {
                    resetRequest();

                    setStateId(
                      event.target.value
                    );
                  }}
                >
                  <option value="">
                    Select a state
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
              </div>
            )}

            <div className="flex gap-3 rounded-lg border bg-muted/40 p-4">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-green-600" />

              <div className="space-y-1">
                <p className="text-sm font-medium">
                  Secure account provisioning
                </p>

                <p className="text-xs text-muted-foreground">
                  The recipient must accept the invitation.
                  Administrative access remains inactive until
                  the invitation is accepted.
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
                I confirm that the email address,
                administrator role and state assignment
                are correct.
              </span>
            </label>
          </fieldset>

          {error && (
            <div
              role="alert"
              className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <AlertCircle className="size-5 shrink-0" />

              {error}
            </div>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={
              submitting ||
              !confirmed ||
              !fullName.trim() ||
              !email.trim() ||
              (
                role === "STATE_ADMIN" &&
                !stateId
              )
            }
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />

                Sending invitation...
              </>
            ) : (
              <>
                <Mail className="mr-2 size-4" />

                Send administrator invitation
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}