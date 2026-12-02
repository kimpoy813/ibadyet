import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSql, ensureSchema } from "@/lib/server/db";
import { createSessionToken, sessionCookieOptions } from "@/lib/server/auth";
import { jsonError, handleRouteError, isEmail } from "@/lib/server/http";


export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (!isEmail(email) || !password) return jsonError(400, "Email and password are required.");

    await ensureSchema();
    const sql = getSql();
    const rows = await sql<{ id: string; password_hash: string; display_name: string }[]>`
      SELECT id, password_hash, display_name FROM ibadyet_users WHERE email = ${email} LIMIT 1
    `;
    const user = rows[0];
    // Always run a compare to avoid leaking which emails exist via timing
    const hash = user?.password_hash ?? "$2a$10$invalidinvalidinvalidinvalidinv";
    const ok = await bcrypt.compare(password, hash);
    if (!user || !ok) return jsonError(401, "Wrong email or password.");

    const token = await createSessionToken({ id: user.id, email, name: user.display_name });
    const { name, options } = sessionCookieOptions();
    const res = NextResponse.json({ user: { id: user.id, email, name: user.display_name } });
    res.cookies.set(name, token, options);
    return res;
  } catch (err) {
    return handleRouteError(err, "Could not sign in.");
  }
}
