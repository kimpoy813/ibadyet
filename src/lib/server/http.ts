import { NextResponse } from "next/server";
import { DbUnavailableError } from "./db";

export function jsonError(status: number, message: string) {
  return NextResponse.json({ error: message }, { status });
}

/** Map unexpected errors to safe JSON responses. */
export function handleRouteError(err: unknown, fallback = "Something went wrong") {
  if (err instanceof DbUnavailableError) {
    return jsonError(
      503,
      "Database not configured yet. Connect Neon (Vercel Marketplace) or set DATABASE_URL, then try again."
    );
  }
  console.error("[ibadyet] route error:", err);
  return jsonError(500, fallback);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const isEmail = (v: string) => EMAIL_RE.test(v);
