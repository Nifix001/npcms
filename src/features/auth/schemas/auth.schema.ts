
import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address"),

  password: z
    .string()
    .min(1, "Password is required"),
});

export const forgotPasswordSchema =
  z.object({
    email: z
      .string()
      .trim()
      .email("Enter a valid email address"),
  });

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(
        12,
        "Password must contain at least 12 characters"
      )
      .max(72, "Password is too long"),

    confirmPassword: z
      .string()
      .min(1, "Confirm your password"),
  })
  .refine(
    (data) =>
      data.password === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  );

export type LoginFormValues =
  z.infer<typeof loginSchema>;

export type ForgotPasswordFormValues =
  z.infer<typeof forgotPasswordSchema>;

export type ResetPasswordFormValues =
  z.infer<typeof resetPasswordSchema>;
