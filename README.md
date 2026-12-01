# iBadyet 🇵🇭

**Ang budgeting app para sa totoong buhay** — connect your e-wallets, bank accounts and cash on hand in one place, budget every peso, and hit your savings goals.

## Features

- **Home dashboard** — net worth across all accounts, this month's income / expenses / savings rate, budget health, upcoming bills, insights, recent activity
- **Wallets** — GCash, Maya, GrabPay, ShopeePay, BDO, BPI, UnionBank, Metrobank, GoTyme + fully custom wallets (name, type, icon, color); cash on hand tracked like any account; simulated secure read-only "link" flow with sync handshake; transfers between any two wallets
- **Transactions** — quick-add (expense / income / transfer) with category grid, search, filters (type, wallet, category, month), date-grouped ledger, CSV export, edit & delete with automatic wallet balance recalculation
- **Monthly budgets** — envelope-style per-category limits with progress bars, 80% warning and over-budget alerts
- **Savings goals** — emoji icons, targets, deadlines with monthly pace projection, one-tap contributions (recorded as ledger transactions)
- **Bills & dues** — recurring bills with due days, autopay flags, one-tap "Pay now" (auto-creates the expense from the right wallet)
- **Reports** — 6-month income vs expense chart, category donut, daily burn-rate area chart, savings-rate stats, CSV export
- **Local-first** — all data stays in your browser (localStorage). Works offline once installed. Reset/reload demo data anytime in Settings
- **PWA-ready** — installable on Android/iOS with app icon and theme color

## Tech

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS v4 · Recharts · lucide-react · date-fns

## Run

```bash
npm install
npm run dev      # development
npm run build    # production build
npm start        # serve production build
```

Open http://localhost:3000 — the app seeds a realistic 6-month demo ledger on first launch (reset anytime in **Settings**).

## Honest note on "connecting" e-wallets

GCash/Maya/banks do not offer open public APIs for individuals. Live balance feeds require a BSP-regulated aggregator (e.g. Brankas, Xendit, Finverse) with commercial agreements and per-user OAuth consent. iBadyet therefore models production behavior faithfully: a secure read-only handshake UI, masked account numbers, sync timestamps — with balances stored in a local ledger you control. Swap the local ledger for an aggregator's API and the rest of the app works unchanged.

## Screenshots

Mobile-first: bottom tab bar (Home · Wallets · + · Budgets · More) with a centered quick-add button; sidebar navigation on desktop.
