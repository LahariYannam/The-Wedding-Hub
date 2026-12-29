"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { RecoveryResult, type RecoveryState } from "./recovery-result";
import { notifySessionChange, sessionChanged } from "./session-sync";
import { Arrow } from "@/modules/homepage/brand";
import {
  MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, authErrors, forgotPasswordSchema,
  loginSchema, resetPasswordSchema, signupSchema, type AuthErrors,
} from "./validation";

const forms = {
  signup: {
    title: <>Create your <em>account</em></>,
    description: "Start planning your wedding together.",
    submit: "Create account", pending: "Creating account…", schema: signupSchema,
  },
  login: {
    title: <>Welcome <em>back</em></>,
    description: "Sign in to continue planning your wedding.",
    submit: "Sign in", pending: "Signing in…", schema: loginSchema,
  },
  "forgot-password": {
    title: <>Forgot <em>password?</em></>,
    description: "Enter your email address to request a reset link.",
    submit: "Send reset link", pending: "Sending…", schema: forgotPasswordSchema,
  },
  "reset-password": {
    title: <>Reset your <em>password</em></>,
    description: "Choose a new password for your account.",
    submit: "Save new password", pending: "Saving…", schema: resetPasswordSchema,
  },
};

const fields = [
  { name: "name", label: "Full name", placeholder: "Your full name", autoComplete: "name", type: "text" },
  { name: "email", label: "Email address", placeholder: "you@example.com", autoComplete: "email", type: "email" },
  { name: "password", label: "Password", placeholder: "Create a password", autoComplete: "new-password", type: "password" },
] as const;

function PasswordToggle({ visible, toggle }: { visible: boolean; toggle: () => void }) {
  return (
    <button
      type="button"
      aria-label={visible ? "Hide password" : "Show password"}
      aria-controls="password"
      onMouseDown={(event) => event.preventDefault()}
      onClick={toggle}
      className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-berry hover:bg-blush sm:px-4"
    >
      <svg aria-hidden="true" className="pointer-events-none" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M1.7 12Q12 -4 22.3 12Q12 28 1.7 12Z" />
        <circle cx="12" cy="12" r="3.25" />
        {visible && <path d="M3 3l18 18" />}
      </svg>
      <span className="pointer-events-none">{visible ? "Hide" : "Show"}</span>
    </button>
  );
}

type AuthFormProps =
  | { mode: "signup" | "login" | "forgot-password"; token?: never }
  | { mode: "reset-password"; token: string };

export function AuthForm({ mode, token }: AuthFormProps) {
  const signingIn = mode === "login";
  const resetting = mode === "reset-password";
  const settings = forms[mode];
  const action = `/api/auth/${mode}`;
  const form = useRef<HTMLFormElement>(null);
  const focusAfterSubmit = useRef(false);
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<AuthErrors>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<RecoveryState>();

  useEffect(() => {
    if (pending || !focusAfterSubmit.current) return;
    focusAfterSubmit.current = false;
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.focus();
  }, [errors, pending]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    focusAfterSubmit.current = true;
    setMessage("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const input = settings.schema.safeParse(resetting ? { ...data, token } : data);
    if (!input.success) {
      setErrors(authErrors(input.error));
      return;
    }

    setErrors({});
    setPending(true);
    try {
      const response = await fetch(action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input.data),
      });
      const { error } = await response.json();
      if (response.ok) {
        if (mode === "forgot-password") setResult("requested");
        else if (resetting) {
          notifySessionChange();
          setResult("updated");
        } else sessionChanged("/account");
        return;
      }
      if (resetting && error.code === "TOKEN_EXPIRED") setResult("expired");
      else if (resetting && error.code === "INVALID_TOKEN") setResult("invalid");
      else if (error.code === "EMAIL_ALREADY_EXISTS") setErrors({ email: error.message });
      else if (error.code === "VALIDATION_ERROR" && Object.keys(error.details ?? {}).length) {
        setErrors(error.details);
      } else setMessage(error.message);
    } catch {
      setMessage("We couldn’t reach The Wedding Hub. Check your connection and try again.");
    }
    setPending(false);
  }

  if (result) {
    return <RecoveryResult state={result} retry={() => {
      setPending(false);
      setResult(undefined);
      requestAnimationFrame(() => form.current?.querySelector("input")?.focus());
    }} />;
  }
  return (
    <>
      <h1>{settings.title}</h1>
      <p className="mt-2 text-pretty text-[clamp(1rem,4.5vw,1.125rem)] text-[#74425f] lg:text-[clamp(1.125rem,1.75vw,1.5rem)]">
        {settings.description}
      </p>
      <form
        ref={form} method="post" action={action} onSubmit={submit} noValidate
        className="mt-6 space-y-5 lg:mt-8 lg:space-y-6"
      >
        {message && (
          <p role="alert" tabIndex={-1} className="flex items-center gap-3 rounded-xl bg-red-100 px-4 py-3 text-red-800">
            <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full border-2 text-sm/4 font-bold">!</span>
            {message}
          </p>
        )}
        {fields.map(({ name, label, placeholder, autoComplete, type }) => {
          if (!(name in settings.schema.shape)) return null;
          const password = name === "password";
          const currentPassword = password && signingIn;
          const newPassword = password && resetting;
          const error = errors[name];
          return (
            <div key={name}>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-2">
                <label htmlFor={name} className="font-bold lg:text-lg">{newPassword ? "New password" : label}</label>
                {currentPassword && (
                  <Link href="/forgot-password" className="-my-1 py-1 font-medium text-berry hover:underline">
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className={password
                ? `flex rounded-xl border bg-white/85 focus-within:border-berry focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-berry ${error ? "border-red-700" : "border-[#af829a]"}`
                : undefined}>
                <input
                  name={name} id={name} required readOnly={pending}
                  type={password && visible ? "text" : type}
                  spellCheck={password ? false : undefined}
                  autoCorrect={password ? "off" : undefined}
                  autoCapitalize={password ? "none" : undefined}
                  autoComplete={currentPassword ? "current-password" : autoComplete}
                  placeholder={currentPassword ? "Enter your password" : newPassword ? "Enter a new password" : placeholder}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? name + "-error" : password && !signingIn ? "password-hint" : undefined}
                  onChange={() => {
                    if (error) setErrors((current) => ({ ...current, [name]: undefined }));
                    if (message) setMessage("");
                  }}
                  className={`min-h-13 min-w-0 rounded-xl py-3 text-base placeholder:text-[#795a6d] lg:min-h-14 lg:text-lg ${password
                    ? "flex-1 bg-transparent pr-1 pl-4 focus:outline-none"
                    : "w-full border border-[#af829a] bg-white/85 px-4 focus:border-berry focus:outline-2 focus:outline-offset-1 aria-invalid:border-red-700"}`}
                />
                {password && <PasswordToggle visible={visible} toggle={() => setVisible((shown) => !shown)} />}
              </div>
              {error ? (
                <p id={name + "-error"} className="mt-1.5 text-sm text-red-800">{error}</p>
              ) : password && !signingIn && (
                <p id="password-hint" className="mt-1.5 text-sm text-muted">
                  Use {MIN_PASSWORD_LENGTH}–{MAX_PASSWORD_LENGTH} characters. Spaces are welcome.
                </p>
              )}
            </div>
          );
        })}
        <button type="submit" disabled={pending} className="primary-action w-full text-lg font-bold disabled:cursor-wait disabled:opacity-75 lg:min-h-14">
          {pending ? (
            <><span aria-hidden="true" className="size-5 rounded-full border-2 border-white/50 border-t-white motion-safe:animate-spin" />
              {settings.pending}</>
          ) : <>{settings.submit} <Arrow className="size-6" /></>}
        </button>
      </form>
      {resetting || mode === "forgot-password" ? (
        <Link href="/login" className="mt-3 flex min-h-11 items-center justify-center gap-2 font-bold text-berry hover:underline lg:text-lg">
          <Arrow className="rotate-180" /> Back to sign in
        </Link>
      ) : (
        <p className="mt-2 text-center lg:text-lg">
          {signingIn ? "New here? " : "Already have an account? "}
          <Link href={signingIn ? "/signup" : "/login"} className="inline-flex min-h-11 items-center font-bold text-berry hover:underline">
            {signingIn ? "Create an account" : "Sign in"}
          </Link>
        </p>
      )}
    </>
  );
}
