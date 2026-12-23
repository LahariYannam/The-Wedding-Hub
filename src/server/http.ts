import "server-only";

import { NextResponse } from "next/server";

export function apiError(status: number, code: string, message: string, details?: Record<string, string>) {
  return NextResponse.json({ error: { code, message, details } }, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!host || !origin || origin !== `${new URL(request.url).protocol}//${host}`) return false;
  return !process.env.NEXT_PUBLIC_APP_URL || origin === new URL(process.env.NEXT_PUBLIC_APP_URL).origin;
}

// Bound the actual bytes read, including when a client omits Content-Length.
export async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json" || !request.body) return null;

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
