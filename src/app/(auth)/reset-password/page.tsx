
"use client";

import { useState } from "react";

import Link from "next/link";

import {
  LockKeyhole,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";

import {
  useForm,
} from "react-hook-form";

import {
  zodResolver,
} from "@hookform/resolvers/zod";

import { toast } from "sonner";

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
  resetPasswordAction,
} from "@/features/auth/actions/auth.actions";

import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/features/auth/schemas/auth.schema";

export default function ResetPasswordPage() {
  const [visible, setVisible] =
    useState(false);

  const {
    register,
    handleSubmit,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(
      resetPasswordSchema
    ),

    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(
    values: ResetPasswordFormValues
  ) {
    const result =
      await resetPasswordAction(values);

    if (!result.success) {
      toast.error(result.message);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="space-y-3">
        <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
          <LockKeyhole className="size-6 text-primary" />
        </div>

        <h1 className="text-3xl font-bold">
          Reset Password
        </h1>

        <p className="text-sm text-muted-foreground">
          Create a new secure password for
          your administrator account.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
      >
        <div className="space-y-2">
          <Label htmlFor="password">
            New Password
          </Label>

          <div className="relative">
            <Input
              id="password"
              type={
                visible
                  ? "text"
                  : "password"
              }
              autoComplete="new-password"
              className="pr-12"
              disabled={isSubmitting}
              {...register("password")}
            />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-0 top-0"
              aria-label={
                visible
                  ? "Hide password"
                  : "Show password"
              }
              onClick={() =>
                setVisible(!visible)
              }
            >
              {visible ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </Button>
          </div>

          {errors.password && (
            <p className="text-xs text-destructive">
              {errors.password.message}
            </p>
          )}

          <p className="text-xs text-muted-foreground">
            Use at least 12 characters.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">
            Confirm Password
          </Label>

          <Input
            id="confirmPassword"
            type={
              visible
                ? "text"
                : "password"
            }
            autoComplete="new-password"
            disabled={isSubmitting}
            {...register("confirmPassword")}
          />

          {errors.confirmPassword && (
            <p className="text-xs text-destructive">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting && (
            <Loader2 className="mr-2 size-4 animate-spin" />
          )}

          {isSubmitting
            ? "Updating Password..."
            : "Reset Password"}
        </Button>
      </form>

      <Link
        href="/forgot-password"
        className="text-sm text-primary hover:underline"
      >
        Request a new recovery link
      </Link>
    </div>
  );
}
