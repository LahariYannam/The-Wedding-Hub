import "server-only";

import { cookies } from "next/headers";
import { SESSION_COOKIE, sessionUser } from "./session";

export async function currentUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // Distinguish an unavailable database from an absent or expired session.
  return sessionUser(token).catch(() => {
    console.error("Could not look up the current session.");
    return undefined;
  });
}
