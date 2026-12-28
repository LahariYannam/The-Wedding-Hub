"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

let channel: BroadcastChannel | undefined;

export function notifySessionChange() {
  // Only signal that other tabs should check their cookie. Never send account data.
  channel?.postMessage("changed");
}

export function sessionChanged(destination: "/account" | "/login" | "/") {
  notifySessionChange();
  window.location.replace(destination);
}

export function SessionSync() {
  const router = useRouter();
  useEffect(() => {
    function refresh() {
      router.refresh();
    }
    function onRestore(event: PageTransitionEvent) {
      if (event.persisted) refresh();
    }

    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel("wedding-hub-session");
      channel.onmessage = refresh;
    }
    window.addEventListener("pageshow", onRestore);
    return () => {
      channel?.close();
      channel = undefined;
      window.removeEventListener("pageshow", onRestore);
    };
  }, [router]);
  return null;
}
