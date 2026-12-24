import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 15;
export const MAX_PASSWORD_LENGTH = 128;
export const RESET_LINK_MINUTES = 30;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export const emailSchema = z.string().trim().max(254, "Use an email address of at most 254 characters.")
  .pipe(z.email({ error: "Enter a valid email address." }));

// Count Unicode code points, including spaces. Never trim or truncate a password.
const password = z.string().min(1, "Enter your password.").refine(
  (value) => value.length <= MAX_PASSWORD_LENGTH * 2 && [...value].length <= MAX_PASSWORD_LENGTH,
  { error: `Use at most ${MAX_PASSWORD_LENGTH} characters.`, abort: true },
);

const newPassword = password.refine(
  (value) => [...value].length >= MIN_PASSWORD_LENGTH,
  `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
);

export const signupSchema = z.strictObject({
  name: z.string().trim().min(1, "Enter your name.").max(120, "Use at most 120 characters for your name."),
  email: emailSchema,
  password: newPassword,
});

export type SignupInput = z.infer<typeof signupSchema>;
export const loginSchema = z.strictObject({ email: emailSchema, password });
export type LoginInput = z.infer<typeof loginSchema>;
export type AuthErrors = Partial<Record<keyof SignupInput, string>>;

export const forgotPasswordSchema = z.strictObject({ email: emailSchema });
export const resetPasswordSchema = z.strictObject({
  token: z.string().trim().min(1).max(512),
  password: newPassword,
});

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export function authErrors(error: z.ZodError): AuthErrors {
  const fields: AuthErrors = {};
  for (const { path: [name], message } of error.issues) {
    if (name === "name" || name === "email" || name === "password") fields[name] ??= message;
  }
  return fields;
}
