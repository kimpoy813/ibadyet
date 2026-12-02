import { NextResponse } from "next/server";
import type postgres from "postgres";
import { getSql, ensureSchema } from "@/lib/server/db";
import { getSessionUser } from "@/lib/server/auth";
import { jsonError, handleRouteError } from "@/lib/server/http";


const MAX_BYTES = 4 * 1024 * 1024; // 4 MB hard cap per snapshot

function validateStateShape(s: unknown): s is import("@/lib/types").AppState {
  if (!s || typeof s !== "object") return false;
  const o = s as Record<string, unknown>;
  return (
    Array.isArray(o.wallets) &&
    Array.isArray(o.transactions) &&
    Array.isArray(o.budgets) &&
    Array.isArray(o.goals) &&
    Array.isArray(o.bills)
  );
}

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError(401, "Not signed in.");
    await ensureSchema();
    const sql = getSql();
    const rows = await sql<{ data: unknown }[]>`SELECT data FROM ibadyet_state WHERE user_id = ${user.id} LIMIT 1`;
    if (rows.length === 0) return jsonError(404, "No saved state yet.");
    return NextResponse.json({ state: rows[0].data });
  } catch (err) {
    return handleRouteError(err, "Could not load your data.");
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError(401, "Not signed in.");
    const raw = await req.text();
    if (raw.length > MAX_BYTES) return jsonError(413, "Snapshot too large.");
    const body = JSON.parse(raw) as { state?: unknown };
    if (!validateStateShape(body?.state)) return jsonError(400, "Malformed state payload.");

    await ensureSchema();
    const sql = getSql();
    await sql`
      INSERT INTO ibadyet_state (user_id, data, updated_at)
      VALUES (${user.id}, ${sql.json(body.state as unknown as postgres.JSONValue)}, now())
      ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
    `;
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof SyntaxError) return jsonError(400, "Malformed JSON body.");
    return handleRouteError(err, "Could not save your data.");
  }
}
