
"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  Eye,
  EyeOff,
  // ArrowRight,
  ShieldCheck,
  Trophy,
  Loader2,
} from "lucide-react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";

import { useRouter } from "next/navigation";

import {
  loginAction,
} from "@/features/auth/actions/auth.actions";

import {
  loginSchema,
  type LoginFormValues,
} from "@/features/auth/schemas/auth.schema";
import Link from "next/link";

// const loginSchema = z.object({
//   email: z.string().email("Enter a valid email address"),
//   password: z.string().min(1, "Password is required"),
// });

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();


  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // const onSubmit = async (_values: LoginValues) => {
  //   // Supabase authentication will be implemented later.
  //   toast.info("Authentication has not been configured yet.");
  // };


  async function onSubmit(
    values: LoginFormValues
  ) {
    try {
      const result =
        await loginAction(values);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);

      router.replace("/dashboard");
      router.refresh();
    } catch {
      toast.error(
        "Something went wrong. Please try again."
      );
    }
  }


  return (
    <div className="grid min-h-screen lg:grid-cols-2">

      {/* Branding section */}
      <section className="relative hidden overflow-hidden bg-[#064E3B] p-12 text-white lg:flex lg:flex-col lg:justify-between">

        <div className="pointer-events-none absolute -right-40 -top-40 size-125 rounded-full border border-white/10" />

        <div className="pointer-events-none absolute -bottom-40 -left-40 size-125 rounded-full border border-white/10" />

        <div className="relative z-10 flex items-center gap-4">
          <div className="flex size-14 items-center justify-center rounded-xl bg-white/10">
            <Trophy className="size-8" />
          </div>

          <div>
            <h1 className="text-2xl font-bold">NPCMS</h1>
            <p className="text-sm text-emerald-200">
              National Principal Cup 2027
            </p>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 max-w-xl"
        >
          <div className="mb-8 flex size-24 items-center justify-center rounded-3xl border border-white/20 bg-white/5">
            <Trophy className="size-12 text-[#D4AF37]" />
          </div>

          <div className="mb-5 inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium">
            Official Championship Management Platform
          </div>

          <h2 className="text-4xl font-bold leading-tight xl:text-5xl">
            Building champions.
            <br />
            Empowering the next generation.
          </h2>

          <p className="mt-6 max-w-md text-base leading-relaxed text-emerald-100/80">
            A unified national platform for managing school
            athlete registrations, identity verification and
            championship participation across Nigeria.
          </p>

          <div className="mt-10 flex gap-12">
            <div>
              <h3 className="text-3xl font-bold">36 + FCT</h3>
              <p className="mt-1 text-sm text-emerald-200">
                National coverage
              </p>
            </div>

            <div>
              <h3 className="text-3xl font-bold">2027</h3>
              <p className="mt-1 text-sm text-emerald-200">
                Championship edition
              </p>
            </div>
          </div>
        </motion.div>

        <p className="relative z-10 text-xs text-emerald-200/80">
          National Principal Cup Management System
        </p>
      </section>

      {/* Login section */}
      <section className="relative flex min-h-screen flex-col items-center justify-center bg-card px-6 py-20 sm:px-12">

        <div className="absolute right-6 top-6">
          <ThemeToggle />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-105"
        >
          <div className="mb-10 lg:hidden">
            <BrandLogo />
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight">
              Welcome back
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              Sign in to access your administrator dashboard.
            </p>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
          >
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>

              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="admin@example.com"
                className="h-12"
                disabled={isSubmitting}
                aria-invalid={!!errors.email}
                {...register("email")}
              />

              {errors.email && (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>

              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="Enter your password"
                  placeholder="Enter your password"
                  className="h-12 pr-12"
                  disabled={isSubmitting}
                  aria-invalid={!!errors.password}
                  {...register("password")}
                />

                <button
                  type="button"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>

              {errors.password && (
                <p className="text-xs text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="flex justify-end">
              {/* <button
                type="button"
                onClick={() =>
                  toast.info("Password recovery is not configured yet.")
                }
                className="text-sm font-medium text-primary hover:underline"
              >
                Forgot password?
              </button> */}
              <Link
                href="/forgot-password"
                className="text-sm font-medium text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-12 w-full gap-2"
            >
              {/* {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <>
                  Sign in
                  <ArrowRight className="size-4" />
                </>
              )} */}
               {isSubmitting && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}

                {isSubmitting
                  ? "Signing in..."
                  : "Sign In"}
            </Button>
          </form>

          <div className="mt-8 border-t pt-6">
            <div className="flex items-center justify-center gap-2">
              <ShieldCheck className="size-4 text-primary" />

              <p className="text-xs text-muted-foreground">
                Authorized administrators only
              </p>
            </div>

            <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">
              Contact your designated administrator if you
              require access to the platform.
            </p>
          </div>
        </motion.div>

        <p className="absolute bottom-6 text-center text-xs text-muted-foreground">
          © 2027 National Principal Cup.
        </p>
      </section>
    </div>
  );
}
