"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AccountNotice } from "@/modules/homepage/account-notice";
import { Arrow } from "@/modules/homepage/brand";
import { DialogTrigger } from "@/modules/homepage/dialog-trigger";
import {
  MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, signupErrors, signupSchema, type SignupErrors,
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

function AccountReady({ created, signedIn }: { created: boolean; signedIn: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (created) heading.current?.focus();
  }, [created]);

  return (
    <div className="space-y-5">
      <h1 tabIndex={-1} ref={heading} className="outline-none">Your account is <em>ready</em></h1>
      <p className="text-lg text-muted">
        {signedIn && "You’re signed in. "}Next, you’ll create your wedding or join your planning team.
        Wedding setup is coming soon.
      </p>
      <Link href="/#sample" className="primary-action">Explore the sample plan <Arrow /></Link>
    </div>
  );
}

export function SignupForm({ activeSession }: { activeSession: boolean }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const focusAfterSubmit = useRef(false);
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<SignupErrors>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState(false);

  useEffect(() => {
    if (pending || !focusAfterSubmit.current) return;
    focusAfterSubmit.current = false;
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.focus();
  }, [errors, pending]);

  if (activeSession || created) return <AccountReady created={created} signedIn={activeSession} />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    focusAfterSubmit.current = true;
    setMessage("");
    const data = new FormData(event.currentTarget);
    const input = signupSchema.safeParse(Object.fromEntries(data));
    if (!input.success) {
      setErrors(signupErrors(input.error));
      return;
    }

    setErrors({});
    setPending(true);
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input.data),
      });
      if (response.status === 201) {
        setCreated(true);
        router.refresh();
        return;
      }
      const { error } = await response.json();
      if (error.code === "EMAIL_ALREADY_EXISTS") setErrors({ email: error.message });
      else if (error.code === "VALIDATION_ERROR" && Object.keys(error.details ?? {}).length) {
        setErrors(error.details);
      } else setMessage(error.message);
    } catch {
      setMessage("We couldn’t reach The Wedding Hub. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <h1>Create your <em>account</em></h1>
      <p className="mt-2 text-[clamp(1rem,4.5vw,1.125rem)] text-[#74425f] lg:text-[clamp(1.125rem,1.75vw,1.5rem)]">
        Start planning your wedding together.
      </p>
      <form
        ref={form} method="post" action="/api/auth/signup" onSubmit={submit} noValidate
        className="mt-6 space-y-5 lg:mt-8 lg:space-y-6"
      >
        {message && (
          <p role="alert" tabIndex={-1} className="rounded-xl bg-red-100 px-4 py-3 text-red-800">{message}</p>
        )}
        {fields.map(({ name, label, placeholder, autoComplete, type }) => {
          const password = name === "password";
          const error = errors[name];
          return (
            <div key={name}>
              <label htmlFor={name} className="mb-1.5 block font-bold lg:text-lg">{label}</label>
              <div className="relative">
                <input
                  name={name} id={name} required readOnly={pending}
                  type={password && visible ? "text" : type} autoComplete={autoComplete}
                  placeholder={placeholder}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? name + "-error" : password ? "password-hint" : undefined}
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
              ) : password && (
                <p id="password-hint" className="mt-1.5 text-sm text-muted">
                  Use {MIN_PASSWORD_LENGTH}–{MAX_PASSWORD_LENGTH} characters. Spaces are welcome.
                </p>
              )}
            </div>
          );
        })}
        <button type="submit" disabled={pending} className="primary-action w-full text-lg font-bold disabled:cursor-wait disabled:opacity-75 lg:min-h-14">
          {pending ? (
            <><span aria-hidden="true" className="size-5 rounded-full border-2 border-white/50 border-t-white motion-safe:animate-spin" />Creating account…</>
          ) : <>Create account <Arrow className="size-6" /></>}
        </button>
      </form>
      <p className="mt-2 text-center lg:text-lg">
        Already have an account?{" "}
        <DialogTrigger dialogId="account-notice" className="min-h-11 font-bold text-berry hover:underline">
          Sign in
        </DialogTrigger>
      </p>
      <AccountNotice />
    </>
  );
}
