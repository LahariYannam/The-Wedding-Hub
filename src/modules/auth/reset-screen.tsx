"use client";

import { useEffect, useState } from "react";
import { AuthForm } from "./auth-form";
import { RecoveryResult } from "./recovery-result";

export function ResetScreen() {
  const [token, setToken] = useState<string>();

  useEffect(() => {
    function readLink() {
      const value = new URLSearchParams(window.location.hash.slice(1)).get("token");
      // Keep the secret in this tab's memory only. Reloading requires reopening the email.
      if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname);
      setToken(value && /^[\w-]{43}$/.test(value) ? value : "");
    }
    const frame = window.requestAnimationFrame(readLink);
    window.addEventListener("hashchange", readLink);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", readLink);
    };
  }, []);

  if (token === undefined) return <p role="status">Opening your reset link…</p>;
  if (!token) return <RecoveryResult state="invalid" />;
  return <AuthForm key={token} mode="reset-password" token={token} />;
}
