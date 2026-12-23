"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { RecoveryNotice } from "./recovery-notice";
import { sessionChanged } from "./session-sync";
import { Arrow } from "@/modules/homepage/brand";
import { DialogTrigger } from "@/modules/homepage/dialog-trigger";
import {
  MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, authErrors, loginSchema, signupSchema, type AuthErrors,
} from "./validation";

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
      onClick={toggle}
      className="absolute inset-y-0 right-1 grid w-12 place-items-center rounded-xl hover:text-berry"
    >
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M1.7 12Q12 -4 22.3 12Q12 28 1.7 12Z" />
        <circle cx="12" cy="12" r="3.25" />
        {visible && <path d="M3 3l18 18" />}
      </svg>
    </button>
  );
}

export function AuthForm({ mode }: { mode: "signup" | "login" }) {
  const signingIn = mode === "login";
  const action = `/api/auth/${mode}`;
  const form = useRef<HTMLFormElement>(null);
  const focusAfterSubmit = useRef(false);
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<AuthErrors>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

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
    const data = new FormData(event.currentTarget);
    const input = (signingIn ? loginSchema : signupSchema).safeParse(Object.fromEntries(data));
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
      if (response.ok) {
        sessionChanged("/account");
        return;
      }
      const { error } = await response.json();
      if (error.code === "EMAIL_ALREADY_EXISTS") setErrors({ email: error.message });
      else if (error.code === "VALIDATION_ERROR" && Object.keys(error.details ?? {}).length) {
        setErrors(error.details);
      } else setMessage(error.message);
    } catch {
      setMessage("We couldn’t reach The Wedding Hub. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <>
      <h1>{signingIn ? <>Welcome <em>back</em></> : <>Create your <em>account</em></>}</h1>
      <p className="mt-2 text-[clamp(1rem,4.5vw,1.125rem)] text-[#74425f] lg:text-[clamp(1.125rem,1.75vw,1.5rem)]">
        {signingIn ? "Sign in to continue planning your wedding." : "Start planning your wedding together."}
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
          if (signingIn && name === "name") return null;
          const password = name === "password";
          const currentPassword = password && signingIn;
          const error = errors[name];
          return (
            <div key={name}>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-2">
                <label htmlFor={name} className="font-bold lg:text-lg">{label}</label>
                {currentPassword && (
                  <DialogTrigger dialogId="recovery-notice" className="-my-1 py-1 font-medium text-berry hover:underline">
                    Forgot password?
                  </DialogTrigger>
                )}
              </div>
              <div className="relative">
                <input
                  name={name} id={name} required readOnly={pending}
                  type={password && visible ? "text" : type}
                  autoComplete={currentPassword ? "current-password" : autoComplete}
                  placeholder={currentPassword ? "Enter your password" : placeholder}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? name + "-error" : password && !signingIn ? "password-hint" : undefined}
                  onChange={() => {
                    if (error) setErrors((current) => ({ ...current, [name]: undefined }));
                    if (message) setMessage("");
                  }}
                  className={`min-h-13 w-full rounded-xl border border-[#af829a] bg-white/85 px-4 py-3 text-base placeholder:text-[#795a6d] focus:border-berry focus:outline-2 focus:outline-offset-1 aria-invalid:border-red-700 lg:min-h-14 lg:text-lg ${password ? "pr-14" : ""}`}
                />
                {password && <PasswordToggle visible={visible} toggle={() => setVisible(!visible)} />}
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
              {signingIn ? "Signing in…" : "Creating account…"}</>
          ) : <>{signingIn ? "Sign in" : "Create account"} <Arrow className="size-6" /></>}
        </button>
      </form>
      <p className="mt-2 text-center lg:text-lg">
        {signingIn ? "New here? " : "Already have an account? "}
        <Link href={signingIn ? "/signup" : "/login"} className="inline-flex min-h-11 items-center font-bold text-berry hover:underline">
          {signingIn ? "Create an account" : "Sign in"}
        </Link>
      </p>
      {signingIn && <RecoveryNotice />}
    </>
  );
}
