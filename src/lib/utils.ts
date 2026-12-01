import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, subMonths } from "date-fns";
import type { AppState, Transaction } from "./types";

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

const php = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const php0 = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

export const fmtPHP = (n: number) => php.format(n || 0);
export const fmtPHP0 = (n: number) => php0.format(n || 0);

export function fmtSignedPHP(n: number) {
  const abs = php.format(Math.abs(n || 0));
  return n < 0 ? `-${abs}` : `+${abs}`;
}

export function todayISO() {
  return toISODate(new Date());
}

export function toISODate(d: Date) {
  const pad = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function monthKey(d: Date | string = new Date()) {
  return (typeof d === "string" ? d : toISODate(d)).slice(0, 7);
}

export function monthLabel(key: string) {
  return format(parseISO(`${key}-01T00:00:00`), "MMMM yyyy");
}

export function fmtDate(iso: string) {
  return format(parseISO(iso), "MMM d, yyyy");
}

export function fmtDateShort(iso: string) {
  return format(parseISO(iso), "MMM d");
}

export function uid(prefix = "id") {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Net effect of one transaction on a wallet balance. */
export function txWalletDelta(t: Transaction, walletId: string): number {
  if (t.type === "income" && t.walletId === walletId) return t.amount;
  if (t.type === "expense" && t.walletId === walletId) return -t.amount;
  if (t.type === "transfer") {
    if (t.walletId === walletId) return -t.amount;
    if (t.toWalletId === walletId) return t.amount;
  }
  return 0;
}

export function computeBalances(state: AppState): Record<string, number> {
  const map: Record<string, number> = {};
  for (const w of state.wallets) map[w.id] = w.initialBalance;
  for (const t of state.transactions) {
    for (const w of state.wallets) {
      const d = txWalletDelta(t, w.id);
      if (d !== 0) map[w.id] += d;
    }
  }
  return map;
}

export function totalBalance(state: AppState): number {
  const b = computeBalances(state);
  return state.wallets.reduce((sum, w) => sum + (b[w.id] ?? 0), 0);
}

export function txInMonth(t: Transaction, key: string) {
  return t.date.slice(0, 7) === key;
}

export interface MonthlyPoint {
  key: string;
  label: string;
  income: number;
  expense: number;
  net: number;
}

export function last6Months(state: AppState): MonthlyPoint[] {
  const out: MonthlyPoint[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const m = subMonths(now, i);
    const key = monthKey(m);
    let income = 0, expense = 0;
    for (const t of state.transactions) {
      if (!txInMonth(t, key)) continue;
      if (t.type === "income") income += t.amount;
      else if (t.type === "expense") expense += t.amount;
    }
    out.push({ key, label: format(m, "MMM"), income, expense, net: income - expense });
  }
  return out;
}

export function spendingByCategory(state: AppState, key: string): Array<{ categoryId: string; total: number }> {
  const map = new Map<string, number>();
  for (const t of state.transactions) {
    if (t.type !== "expense" || !txInMonth(t, key)) continue;
    map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount);
  }
  return [...map.entries()]
    .map(([categoryId, total]) => ({ categoryId, total }))
    .sort((a, b) => b.total - a.total);
}

export function spentInCategory(state: AppState, categoryId: string, key: string): number {
  let sum = 0;
  for (const t of state.transactions) {
    if (t.type === "expense" && t.categoryId === categoryId && txInMonth(t, key)) sum += t.amount;
  }
  return sum;
}

export function monthIncomeExpense(state: AppState, key: string) {
  let income = 0, expense = 0;
  for (const t of state.transactions) {
    if (!txInMonth(t, key)) continue;
    if (t.type === "income") income += t.amount;
    else if (t.type === "expense") expense += t.amount;
  }
  return { income, expense, net: income - expense };
}

export function dailySpendThisMonth(state: AppState): Array<{ day: string; total: number }> {
  const now = new Date();
  const start = startOfMonth(now);
  const today = new Date();
  const days = eachDayOfInterval({ start, end: today });
  const map = new Map<string, number>();
  for (const t of state.transactions) {
    if (t.type !== "expense" || !isSameMonth(parseISO(t.date), now)) continue;
    map.set(t.date, (map.get(t.date) ?? 0) + t.amount);
  }
  return days.map((d) => {
    const key = toISODate(d);
    return { day: format(d, "d"), total: map.get(key) ?? 0 };
  });
}

export function monthProgress(): number {
  const now = new Date();
  const total = endOfMonth(now).getDate();
  return now.getDate() / total;
}

export function transactionsToCSV(transactions: Transaction[], state: AppState): string {
  const walletName = (id?: string) => state.wallets.find((w) => w.id === id)?.name ?? "";
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = ["Date", "Type", "Category", "Amount (PHP)", "Wallet", "To Wallet", "Merchant", "Note"];
  const rows = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((t) =>
      [
        t.date, t.type, t.categoryId, t.amount.toFixed(2), walletName(t.walletId),
        t.toWalletId ? walletName(t.toWalletId) : "", t.merchant ?? "", t.note ?? "",
      ].map(esc).join(",")
    );
  return [header.join(","), ...rows].join("\n");
}

export function downloadCSV(filename: string, csv: string) {
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
