
"use client";

import { useState } from "react";

import Link from "next/link";

import {
  ArrowLeft,
  Mail,
  Loader2,
  CheckCircle2,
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
  forgotPasswordAction,
} from "@/features/auth/actions/auth.actions";

import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "@/features/auth/schemas/auth.schema";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(
      forgotPasswordSchema
    ),

    defaultValues: {
      email: "",
    },
  });

  async function onSubmit(
    values: ForgotPasswordFormValues
  ) {
    try {
      const result =
        await forgotPasswordAction(values);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      setSent(true);
      toast.success(result.message);
    } catch {
      toast.error(
        "Unable to process your request."
      );
    }
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="space-y-3">
        <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
          <Mail className="size-6 text-primary" />
        </div>

        <h1 className="text-3xl font-bold">
          Forgot Password?
        </h1>

        <p className="text-sm text-muted-foreground">
          Enter your registered administrator
          email address to request password
          reset instructions.
        </p>
      </div>

      {sent ? (
        <div className="space-y-4 rounded-xl border p-5">
          <CheckCircle2 className="size-8 text-emerald-600" />

          <h2 className="font-semibold">
            Check your email
          </h2>

          <p className="text-sm text-muted-foreground">
            If an eligible account exists,
            password reset instructions will
            be sent to the registered email.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-5"
        >
          <div className="space-y-2">
            <Label htmlFor="email">
              Email Address
            </Label>

            <Input
              id="email"
              type="email"
              placeholder="admin@example.com"
              autoComplete="email"
              disabled={isSubmitting}
              {...register("email")}
            />

            {errors.email && (
              <p className="text-xs text-destructive">
                {errors.email.message}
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
              ? "Sending..."
              : "Send Reset Instructions"}
          </Button>
        </form>
      )}

      <Link
        href="/login"
        className="flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="size-4" />

        Back to Sign In
      </Link>
    </div>
  );
}
