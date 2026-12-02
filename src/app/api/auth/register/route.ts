import { NextResponse } from "next/server";
import type postgres from "postgres";
import bcrypt from "bcryptjs";
import { getSql, ensureSchema, demoStateJson } from "@/lib/server/db";
import { createSessionToken, sessionCookieOptions } from "@/lib/server/auth";
import { jsonError, handleRouteError, isEmail } from "@/lib/server/http";


export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    const displayName = String(body?.displayName ?? "").trim().slice(0, 60);

    if (!isEmail(email)) return jsonError(400, "Enter a valid email address.");
    if (password.length < 8) return jsonError(400, "Password must be at least 8 characters.");
    if (displayName.length < 2) return jsonError(400, "Tell us your name (2+ characters).");

    await ensureSchema();
    const sql = getSql();

    const existing = await sql`SELECT id FROM ibadyet_users WHERE email = ${email} LIMIT 1`;
    if (existing.length > 0) return jsonError(409, "An account with this email already exists. Try signing in instead.");

    const passwordHash = await bcrypt.hash(password, 10);
    const rows = await sql<{ id: string }[]>`
      INSERT INTO ibadyet_users (email, password_hash, display_name)
      VALUES (${email}, ${passwordHash}, ${displayName})
      RETURNING id
    `;
    const userId = rows[0].id;

    // Seed the demo ledger so a new account opens to a live-looking app
    await sql`
      INSERT INTO ibadyet_state (user_id, data)
      VALUES (${userId}, ${sql.json(demoStateJson() as unknown as postgres.JSONValue)})
    `;

    const token = await createSessionToken({ id: userId, email, name: displayName });
    const { name, options } = sessionCookieOptions();
    const res = NextResponse.json({ user: { id: userId, email, name: displayName } }, { status: 201 });
    res.cookies.set(name, token, options);
    return res;
  } catch (err) {
    return handleRouteError(err, "Could not create the account.");
  }
}
