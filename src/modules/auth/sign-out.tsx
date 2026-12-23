"use client";

import { useState } from "react";
import { sessionChanged } from "./session-sync";

export function SignOut({ inHeader = false }: { inHeader?: boolean }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    if (pending) return;
    setPending(true);
    setFailed(false);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (response.ok || response.status === 401) {
        sessionChanged("/");
        return;
      }
    } catch {
      // Keep the sign-out action available after a connection failure.
    }
    setFailed(true);
    setPending(false);
  }

  return (
    <div className="relative">
      <button
        type="button" disabled={pending} onClick={signOut}
        className="min-h-11 whitespace-nowrap px-1 text-sm font-semibold text-berry hover:underline disabled:cursor-wait lg:text-base"
      >
        {pending ? "Signing out…" : "Sign out"}
      </button>
      {failed && (
        <p role="alert" className={`rounded-lg bg-red-100 p-3 text-sm text-red-800 ${inHeader ? "absolute right-0 z-10 w-48" : ""}`}>
          Couldn’t sign out. Please try again.
        </p>
      )}
    </div>
  );
}
