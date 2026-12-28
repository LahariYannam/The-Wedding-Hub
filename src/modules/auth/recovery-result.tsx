"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Arrow } from "@/modules/homepage/brand";
import { RESET_LINK_MINUTES } from "./validation";

const states = {
  requested: {
    title: <>Check your <em>email</em></>,
    description: `If there’s an account for this email, we’ll send a password reset link. It expires in ${RESET_LINK_MINUTES} minutes.`,
    action: "Back to sign in",
    icon: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  },
  updated: {
    title: <>Password <em>updated</em></>,
    description: "We’ve signed this account out on all devices. You can now sign in with your new password.",
    action: "Sign in",
    icon: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>,
  },
  expired: {
    title: <>Link <em>expired</em></>,
    description: "This reset link has expired. Request a new one to change your password.",
    action: "Request a new link",
    icon: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  },
  invalid: {
    title: <>Link <em>unavailable</em></>,
    description: "This reset link is missing, expired or already used. Open the full link from your email or request a new one.",
    action: "Request a new link",
    icon: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6m0 3v.1" /></>,
  },
};

export type RecoveryState = keyof typeof states;

export function RecoveryResult({ state, retry }: { state: RecoveryState; retry?: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const { title, description, action, icon } = states[state];
  const needsLink = state === "expired" || state === "invalid";
  const destination = needsLink ? "/forgot-password" : state === "updated" ? "/login?afterReset=1" : "/login";

  return (
    <>
      <div className="mb-4 grid size-15 place-items-center rounded-full bg-blush text-berry lg:mb-6 lg:size-18">
        <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {icon}
        </svg>
      </div>
      <h1 ref={heading} tabIndex={-1} className="outline-none">{title}</h1>
      <p className="mt-3 text-pretty text-lg text-[#74425f] lg:text-xl">{description}</p>
      <Link href={destination} className="primary-action mt-6 w-full text-lg lg:mt-8 lg:min-h-14">
        {action} <Arrow className="size-6" />
      </Link>
      {state !== "updated" && (
        <div className="mt-3 text-center font-bold text-berry lg:text-lg">
          {needsLink ? (
            <Link href="/login" className="inline-flex min-h-11 items-center hover:underline">Back to sign in</Link>
          ) : (
            <button type="button" onClick={retry} className="min-h-11 hover:underline">Try another email</button>
          )}
        </div>
      )}
    </>
  );
}
