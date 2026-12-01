"use client";

import Link from "next/link";
import { format } from "date-fns";
import {
  ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Banknote, Smartphone,
  PiggyBank, ChevronRight, AlertTriangle, Sparkles, CheckCircle2,
  TrendingUp, TrendingDown, Flame,
} from "lucide-react";
import { useStore } from "@/lib/store";
import {
  cx, fmtPHP, fmtPHP0, monthKey, monthLabel,
  monthIncomeExpense, spendingByCategory, spentInCategory, monthProgress,
} from "@/lib/utils";
import { categoryById } from "@/lib/categories";
import { Card, SectionHeader, ProgressBar } from "@/components/ui";
import TransactionRow from "@/components/TransactionRow";

export default function Dashboard() {
  const { state, balances, totalBalance, cashOnHand, openQuickAdd } = useStore();
  const mk = monthKey();
  const { income, expense, net } = monthIncomeExpense(state, mk);
  const savingRate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;

  const walletTotal = state.wallets.filter((w) => w.type !== "cash").reduce((s, w) => s + (balances[w.id] ?? 0), 0);

  // budgets with usage this month
  const budgetUsage = state.budgets
    .map((b) => {
      const spent = spentInCategory(state, b.categoryId, mk);
      return { ...b, spent, pct: b.limit > 0 ? (spent / b.limit) * 100 : 0 };
    })
    .sort((a, b) => b.pct - a.pct);
  const overCount = budgetUsage.filter((b) => b.pct >= 100).length;
  const nearCount = budgetUsage.filter((b) => b.pct >= 80 && b.pct < 100).length;

  // upcoming bills (not yet paid this month)
  const paidBillIds = new Set(
    state.transactions.filter((t) => t.billId && t.date.slice(0, 7) === mk).map((t) => t.billId)
  );
  const today = new Date().getDate();
  const upcomingBills = state.bills
    .filter((b) => !paidBillIds.has(b.id))
    .map((b) => ({ ...b, daysLeft: b.dueDay - today }))
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .slice(0, 3);

  // insights
  const spend = spendingByCategory(state, mk).filter((s) => s.categoryId !== "savings");
  const topCat = spend[0] ? categoryById(spend[0].categoryId) : null;
  const totalSpend = spend.reduce((s, x) => s + x.total, 0);
  const topPct = topCat && totalSpend > 0 ? Math.round((spend[0].total / totalSpend) * 100) : 0;
  const progress = monthProgress();

  const recent = [...state.transactions]
    .sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)))
    .slice(0, 6);

  const goalsPreview = state.goals
    .map((g) => ({ ...g, pct: g.target > 0 ? (g.saved / g.target) * 100 : 0 }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 2);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Magandang umaga" : hour < 18 ? "Magandang hapon" : "Magandang gabi";

  return (
    <div className="space-y-5">
      {/* Greeting */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-muted">{greeting} 👋</p>
          <h1 className="text-[22px] lg:text-2xl font-black text-pine-950 tracking-tight leading-tight mt-0.5">
            Your money, at a glance
          </h1>
        </div>
        <div className="hidden sm:block text-right">
          <p className="text-[10px] uppercase tracking-wider text-ink-muted font-bold">This month</p>
          <p className="text-xs font-bold text-pine-800">{monthLabel(mk)}</p>
        </div>
      </div>

      {/* Hero balance card */}
      <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-pine-800 via-pine-900 to-pine-950 text-white p-5 sm:p-6 shadow-xl shadow-pine-900/25 border border-pine-700/50">
        <div aria-hidden className="absolute -top-20 -right-16 w-64 h-64 rounded-full bg-limey/10 blur-3xl" />
        <div aria-hidden className="absolute -bottom-24 -left-10 w-56 h-56 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] uppercase tracking-[0.22em] font-bold text-limey/90">Total Balance</p>
            <PiggyBank size={18} className="text-limey/80" />
          </div>
          <p className="mt-1.5 text-[34px] sm:text-4xl leading-none font-black tabular-nums tracking-tight">
            {fmtPHP(totalBalance)}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[10.5px] font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 border border-white/10 px-2.5 py-1">
              <Banknote size={12} className="text-amber-300" /> Cash {fmtPHP0(cashOnHand)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 border border-white/10 px-2.5 py-1">
              <Smartphone size={12} className="text-sky-300" /> E-wallets & banks {fmtPHP0(walletTotal)}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-3 divide-x divide-white/10 rounded-2xl bg-black/25 border border-white/10 overflow-hidden">
            <div className="px-3 py-2.5">
              <p className="text-[8.5px] uppercase tracking-wider text-emerald-300/90 font-bold flex items-center gap-1"><ArrowDownLeft size={10} /> Income</p>
              <p className="text-[13px] sm:text-sm font-extrabold tabular-nums mt-0.5">{fmtPHP0(income)}</p>
            </div>
            <div className="px-3 py-2.5">
              <p className="text-[8.5px] uppercase tracking-wider text-rose-300/90 font-bold flex items-center gap-1"><ArrowUpRight size={10} /> Expenses</p>
              <p className="text-[13px] sm:text-sm font-extrabold tabular-nums mt-0.5">{fmtPHP0(expense)}</p>
            </div>
            <div className="px-3 py-2.5">
              <p className="text-[8.5px] uppercase tracking-wider text-limey/90 font-bold flex items-center gap-1"><TrendingUp size={10} /> Saved</p>
              <p className="text-[13px] sm:text-sm font-extrabold tabular-nums mt-0.5">{savingRate}% <span className="text-[9px] text-white/50 font-semibold">rate</span></p>
            </div>
          </div>

          {/* Quick actions */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { label: "Expense", type: "expense" as const, icon: ArrowUpRight, cls: "bg-rose-400/15 text-rose-200 border-rose-300/20 hover:bg-rose-400/25" },
              { label: "Income", type: "income" as const, icon: ArrowDownLeft, cls: "bg-emerald-400/15 text-emerald-200 border-emerald-300/20 hover:bg-emerald-400/25" },
              { label: "Transfer", type: "transfer" as const, icon: ArrowLeftRight, cls: "bg-sky-400/15 text-sky-200 border-sky-300/20 hover:bg-sky-400/25" },
            ].map(({ label, type, icon: Icon, cls }) => (
              <button
                key={label}
                onClick={() => openQuickAdd(type)}
                className={cx("flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-[11px] font-bold transition-all active:scale-[0.97]", cls)}
              >
                <Icon size={14} strokeWidth={2.5} /> {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Budget alert strip */}
      {(overCount > 0 || nearCount > 0) && (
        <Link href="/budgets" className="flex items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 hover:border-amber-400 transition-colors">
          <span className="w-9 h-9 rounded-xl bg-amber-400/30 text-amber-700 flex items-center justify-center shrink-0">
            <AlertTriangle size={18} />
          </span>
          <span className="text-xs font-semibold text-amber-900 leading-snug">
            {overCount > 0 && <>{overCount} budget{overCount > 1 ? "s" : ""} exceeded. </>}
            {nearCount > 0 && <>{nearCount} near the limit (80%+). </>}
            <span className="underline underline-offset-2">Review budgets →</span>
          </span>
        </Link>
      )}

      <div className="grid lg:grid-cols-5 gap-5">
        {/* Budgets snapshot */}
        <Card className="lg:col-span-3 p-4 sm:p-5">
          <SectionHeader
            title="Budgets this month"
            action={<Link href="/budgets" className="text-pine-700 hover:text-pine-900 flex items-center gap-0.5">Manage <ChevronRight size={13} /></Link>}
          />
          {budgetUsage.length === 0 ? (
            <p className="text-xs text-ink-muted py-6 text-center">No budgets yet — set one in the Budgets tab.</p>
          ) : (
            <ul className="divide-y divide-pine-900/[0.06]">
              {budgetUsage.slice(0, 5).map((b) => {
                const cat = categoryById(b.categoryId);
                const Icon = cat.icon;
                return (
                  <li key={b.id} className="py-2.5 flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${cat.color}1f`, color: cat.color }}>
                      <Icon size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-[11.5px] font-bold text-pine-950 truncate">{cat.name}</p>
                        <p className="text-[10px] tabular-nums text-ink-muted shrink-0">
                          <span className={cx("font-bold", b.pct >= 100 ? "text-rose-600" : "text-pine-900")}>{fmtPHP0(b.spent)}</span> / {fmtPHP0(b.limit)}
                        </p>
                      </div>
                      <ProgressBar pct={b.pct} className="mt-1.5" />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Bills due */}
        <Card className="lg:col-span-2 p-4 sm:p-5">
          <SectionHeader
            title="Upcoming bills"
            action={<Link href="/bills" className="text-pine-700 hover:text-pine-900 flex items-center gap-0.5">All <ChevronRight size={13} /></Link>}
          />
          {upcomingBills.length === 0 ? (
            <div className="py-5 text-center">
              <CheckCircle2 size={28} className="text-emerald-500 mx-auto mb-1.5" />
              <p className="text-xs font-bold text-pine-950">All bills paid for {monthLabel(mk).split(" ")[0]}!</p>
              <p className="text-[10.5px] text-ink-muted">Nothing left to pay this month.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {upcomingBills.map((b) => (
                <li key={b.id} className="flex items-center gap-2.5 rounded-2xl border border-pine-900/10 px-3 py-2.5">
                  <span className={cx(
                    "w-9 h-9 rounded-xl flex flex-col items-center justify-center shrink-0 leading-none",
                    b.daysLeft < 0 ? "bg-rose-100 text-rose-700" : b.daysLeft <= 3 ? "bg-amber-100 text-amber-800" : "bg-pine-900/5 text-pine-800"
                  )}>
                    <span className="text-[13px] font-black">{b.dueDay}</span>
                    <span className="text-[6.5px] font-bold uppercase">{format(new Date(), "MMM")}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11.5px] font-bold text-pine-950 truncate">{b.name}</span>
                    <span className={cx("block text-[9.5px] font-semibold", b.daysLeft < 0 ? "text-rose-600" : "text-ink-muted")}>
                      {b.daysLeft < 0 ? `${-b.daysLeft}d overdue` : b.daysLeft === 0 ? "Due today" : `In ${b.daysLeft} day${b.daysLeft > 1 ? "s" : ""}`}
                      {b.autopay ? " · Auto-pay" : ""}
                    </span>
                  </span>
                  <span className="text-[11px] font-extrabold tabular-nums text-pine-950 shrink-0">{fmtPHP0(b.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid lg:grid-cols-5 gap-5">
        {/* Recent transactions */}
        <Card className="lg:col-span-3 p-3 sm:p-4">
          <div className="px-1.5 pt-1.5">
            <SectionHeader
              title="Recent transactions"
              action={<Link href="/transactions" className="text-pine-700 hover:text-pine-900 flex items-center gap-0.5">See all <ChevronRight size={13} /></Link>}
            />
          </div>
          <div className="divide-y divide-pine-900/[0.05]">
            {recent.map((tx) => (
              <TransactionRow key={tx.id} tx={tx} wallets={state.wallets} onEdit={(t) => openQuickAdd(t.type, t)} />
            ))}
            {recent.length === 0 && <p className="text-xs text-ink-muted text-center py-8">No transactions yet. Tap + to add your first one.</p>}
          </div>
        </Card>

        {/* Insights + goals */}
        <div className="lg:col-span-2 space-y-5">
          <Card className="p-4 sm:p-5 bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200/60">
            <SectionHeader title="Insights" />
            <ul className="space-y-2.5 text-[11.5px] leading-snug text-amber-950">
              {topCat && (
                <li className="flex gap-2">
                  <Flame size={14} className="shrink-0 mt-0.5 text-orange-500" />
                  <span><b>{topCat.name}</b> is your biggest spend this month — {fmtPHP0(spend[0].total)} ({topPct}% of expenses).</span>
                </li>
              )}
              <li className="flex gap-2">
                {net >= 0
                  ? <TrendingUp size={14} className="shrink-0 mt-0.5 text-emerald-600" />
                  : <TrendingDown size={14} className="shrink-0 mt-0.5 text-rose-500" />}
                <span>
                  {net >= 0
                    ? <>You&apos;re <b>{fmtPHP0(net)} ahead</b> this month. Keep it up!</>
                    : <>You&apos;ve spent <b>{fmtPHP0(-net)} more</b> than you earned this month.</>}
                </span>
              </li>
              <li className="flex gap-2">
                <Sparkles size={14} className="shrink-0 mt-0.5 text-amber-600" />
                <span>Day {new Date().getDate()} of {new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate()} — {Math.round(progress * 100)}% of the month gone. Review budgets before payday splurge.</span>
              </li>
            </ul>
          </Card>

          <Card className="p-4 sm:p-5">
            <SectionHeader
              title="Savings goals"
              action={<Link href="/goals" className="text-pine-700 hover:text-pine-900 flex items-center gap-0.5">All <ChevronRight size={13} /></Link>}
            />
            <div className="space-y-3">
              {goalsPreview.map((g) => (
                <div key={g.id} className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-2xl flex items-center justify-center text-lg shrink-0" style={{ backgroundColor: `${g.color}22` }}>{g.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[11.5px] font-bold text-pine-950 truncate">{g.name}</p>
                      <p className="text-[10px] tabular-nums font-bold text-pine-800 shrink-0">{Math.round(g.pct)}%</p>
                    </div>
                    <ProgressBar pct={g.pct} tone="lime" className="mt-1" />
                    <p className="text-[9px] text-ink-muted mt-0.5 tabular-nums">{fmtPHP0(g.saved)} of {fmtPHP0(g.target)}</p>
                  </div>
                </div>
              ))}
              {goalsPreview.length === 0 && <p className="text-xs text-ink-muted">No goals yet. Create one to start saving with purpose.</p>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
