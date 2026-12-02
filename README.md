# iBadyet 🇵🇭

**Ang budgeting app — every peso, one ledger.** Personal budgeting PWA for the Philippine context (₱): e-wallets, bank accounts and cash on hand in one place, with envelope budgets, bills and savings goals — now with **real per-user accounts backed by Neon Postgres**.

## Features

- **Accounts & sync** — email + password sign-up/sign-in (bcrypt-hashed, signed httpOnly session cookies). Each user gets a private ledger; data syncs to Neon Postgres and works offline from a local cache. Legacy on-device data is imported automatically on first sign-in. Delete-your-account wipe included.
- **Dashboard** — net worth, cash vs wallet split, month income/expenses/savings rate, budget health, upcoming bills, auto-insights, recent activity
- **Wallets** — GCash, Maya, GrabPay, ShopeePay, BDO, BPI, UnionBank, Metrobank, GoTyme + fully custom wallets; simulated secure read-only "link wallet" handshake; transfers between any wallets
- **Transactions** — quick-add (expense/income/transfer), search, filters, date-grouped ledger, CSV export, balance-safe edit/delete
- **Budgets** — monthly per-category envelopes with 80% warning / over-budget alerts
- **Savings goals** — targets, deadlines with ₱/month pace, one-tap contributions recorded as ledger transactions
- **Bills** — recurring bills, autopay flags, one-tap "Pay now" posts the expense from the right wallet
- **Reports** — 6-month income vs expense, category donut, daily burn rate, CSV export
- **Design** — Minimal Slate Mono: near-black slate panels, one deep teal accent, warm off-white surfaces; installable PWA, custom peso/wallet icon

## Stack

Next.js 16 (App Router, Turbopack, static prerender + dynamic API) · React 19 · TypeScript · Tailwind CSS v4 · Recharts · jose (JWT) · bcryptjs · postgres.js → Neon

## Environment variables

| Var | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | Neon pooled connection string (`postgresql://…neon.tech/…`). Vercel injects it automatically when the Neon Marketplace integration is connected to the project. |
| `AUTH_SECRET` | recommended | 32+ random chars signing session JWTs. Falls back to `DATABASE_URL` as entropy if unset (dev only). |

Schema is created automatically on first request (idempotent `CREATE TABLE IF NOT EXISTS`). No migration step needed.

## Setup (Neon via Vercel, ~2 min)

1. Vercel dashboard → your **ibadyet** project → **Storage → Browse Marketplace → Neon** → create a database and connect it to the project (Production + Preview).
2. Vercel auto-injects `DATABASE_URL`. Add `AUTH_SECRET` under **Settings → Environment Variables** (any 32+ char random string), or ask the agent to set it.
3. Redeploy. Open the site, **Create account**, sign in on any device.
4. Local dev: `DATABASE_URL=postgresql://localhost:5432/postgres npm run dev` (works with any Postgres; PGlite also works for a throwaway local DB).

## Run

```bash
npm install
npm run dev
npm run build && npm start
```

New accounts are seeded with a realistic demo ledger (semi-monthly payday, GCash/Maya loads, Meralco/Puregold/Grab) — wipe or reload it anytime in **Settings**.

## Honest notes

- **E-wallet linking** is a production-shaped *simulation*: GCash/Maya/PH banks expose no public individual-account APIs. Real feeds need a BSP-regulated aggregator (Brankas, Xendit, Finverse) with commercial credentials; the link flow is built to drop one in.
- **Sync model**: one JSON snapshot per user (`ibadyet_state`), optimistic client state with debounced writes — simple and race-safe enough at this scale. Concurrent edits across devices are last-write-wins.
- Sessions are stateless JWTs (30 days); sign-out clears the cookie; account deletion cascades.

## Verification log (v2)

End-to-end tested against a real Postgres (PGlite socket): register → cookie → seeded demo state → PUT roundtrip persists → wrong password 401 → duplicate email 409 → middleware redirects (/ → /login) → /api/state 401 unauthenticated → logout → re-login → second user isolated from first user's data → account delete cascades.
