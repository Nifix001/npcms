"use client";

import {
  useRef,
  useState,
} from "react";

import type {
  FormEvent,
} from "react";

import {
  Eye,
  EyeOff,
  LockKeyhole,
  Loader2,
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
  changeMyAdministratorPasswordAction,
} from "../actions/account-security.actions";

import {
  changeAdministratorPasswordSchema,
} from "../schemas/profile.schema";

import {
  PROFILE_MESSAGES,
} from "../constants/profile.constants";


interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  autoComplete: string;
  disabled: boolean;
  onChange: (value: string) => void;
}


function PasswordField({
  id,
  label,
  value,
  autoComplete,
  disabled,
  onChange,
}: PasswordFieldProps) {

  const [visible, setVisible] =
    useState(false);

  return (

    <div className="space-y-2">

      <Label htmlFor={id}>

        {label}

      </Label>

      <div className="relative">

        <Input

          id={id}

          type={
            visible
              ? "text"
              : "password"
          }

          value={value}

          autoComplete={autoComplete}

          disabled={disabled}

          required

          className="pr-11"

          onChange={(event) =>
            onChange(event.target.value)
          }

        />

        <button

          type="button"

          disabled={disabled}

          aria-label={
            visible
              ? "Hide password"
              : "Show password"
          }

          aria-pressed={visible}

          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"

          onClick={() =>
            setVisible((previous) => !previous)
          }

        >

          {visible ? (

            <EyeOff className="size-4" />

          ) : (

            <Eye className="size-4" />

          )}

        </button>

      </div>

    </div>

  );
}


export function ChangePasswordForm() {

  const [currentPassword, setCurrentPassword] =
    useState("");

  const [newPassword, setNewPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [submitting, setSubmitting] =
    useState(false);

  const [completed, setCompleted] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const busyRef =
    useRef(false);


  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (
      busyRef.current ||
      completed
    ) {
      return;
    }

    const parsed =
      changeAdministratorPasswordSchema
        .safeParse({

          currentPassword,

          newPassword,

          confirmPassword,

        });

    if (!parsed.success) {

      setError(
        parsed.error.issues[0]?.message ??
        "Invalid password information."
      );

      return;
    }

    busyRef.current = true;

    setSubmitting(true);

    setError(null);

    try {

      const result =
        await changeMyAdministratorPasswordAction(
          parsed.data
        );

      if (!result.success) {

        setError(result.error);

        return;
      }

      setCurrentPassword("");

      setNewPassword("");

      setConfirmPassword("");

      setCompleted(true);

      toast.success(
        PROFILE_MESSAGES.PASSWORD_CHANGED
      );

      if (
        !result.data.otherSessionsRevoked
      ) {

        toast.warning(
          "Password changed, but other session revocation could not be confirmed."
        );

      }

    } catch {

      setError(
        "Unable to confirm the password change. Try signing in with your new password before retrying."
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

          <LockKeyhole className="size-5" />

          Change password

        </CardTitle>

        <CardDescription>

          Protect your administrator account
          with a strong, unique password.

        </CardDescription>

      </CardHeader>


      <CardContent>

        {completed ? (

          <div className="space-y-4">

            <div
              role="status"
              className="rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm"
            >

              Your password has been changed.
              Sign out using the dashboard logout
              control, then sign in with your new
              password.

            </div>

          </div>

        ) : (

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >

            <PasswordField

              id="current-password"

              label="Current password"

              value={currentPassword}

              autoComplete="current-password"

              disabled={submitting}

              onChange={setCurrentPassword}

            />


            <PasswordField

              id="new-password"

              label="New password"

              value={newPassword}

              autoComplete="new-password"

              disabled={submitting}

              onChange={setNewPassword}

            />


            <PasswordField

              id="confirm-new-password"

              label="Confirm new password"

              value={confirmPassword}

              autoComplete="new-password"

              disabled={submitting}

              onChange={setConfirmPassword}

            />


            <div className="space-y-1 rounded-lg border bg-muted/30 p-4 text-xs text-muted-foreground">

              <p className="font-medium text-foreground">

                Password requirements

              </p>

              <p>Use at least 12 characters.</p>

              <p>Use a unique password or passphrase.</p>

              <p>Do not reuse your current password.</p>

              <p>Both new password fields must match.</p>

            </div>


            {error && (

              <p
                role="alert"
                className="text-sm text-destructive"
              >

                {error}

              </p>

            )}


            <Button

              type="submit"

              disabled={
                submitting ||
                !currentPassword ||
                !newPassword ||
                !confirmPassword
              }

            >

              {submitting && (

                <Loader2 className="mr-2 size-4 animate-spin" />

              )}

              {
                submitting

                  ? "Updating password..."

                  : "Update password"
              }

            </Button>

          </form>

        )}

      </CardContent>

    </Card>

  );
}