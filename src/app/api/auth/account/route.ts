import { NextResponse } from "next/server";
import { getSql, ensureSchema, DbUnavailableError } from "@/lib/server/db";
import { getSessionUser, SESSION_COOKIE } from "@/lib/server/auth";
import { jsonError, handleRouteError } from "@/lib/server/http";


/** Permanently delete the signed-in account and ALL of its data. */
export async function DELETE() {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError(401, "Not signed in.");
    await ensureSchema();
    const sql = getSql();
    await sql`DELETE FROM ibadyet_users WHERE id = ${user.id}`; // cascades to ibadyet_state
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  } catch (err) {
    if (err instanceof DbUnavailableError) return handleRouteError(err);
    return handleRouteError(err, "Could not delete the account.");
  }
}
