"use client";

import { useMemo, useState } from "react";
import { Search, Download, Trash2, X, ArrowLeftRight, Inbox } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, fmtPHP, fmtDate, monthKey, txInMonth, downloadCSV, transactionsToCSV } from "@/lib/utils";
import { categoryById, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";
import { Card, EmptyState, Modal, SectionHeader } from "@/components/ui";
import TransactionRow from "@/components/TransactionRow";
import type { TxType } from "@/lib/types";

export default function TransactionsPage() {
  const { state, deleteTransaction, openQuickAdd, toast } = useStore();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TxType>("all");
  const [walletFilter, setWalletFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const months = useMemo(() => {
    const set = new Set(state.transactions.map((t) => monthKey(t.date)));
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [state.transactions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...state.transactions]
      .filter((t) => {
        if (typeFilter !== "all" && t.type !== typeFilter) return false;
        if (walletFilter !== "all" && t.walletId !== walletFilter && t.toWalletId !== walletFilter) return false;
        if (categoryFilter !== "all" && t.categoryId !== categoryFilter) return false;
        if (monthFilter !== "all" && !txInMonth(t, monthFilter)) return false;
        if (!q) return true;
        const cat = categoryById(t.categoryId).name.toLowerCase();
        return (
          (t.merchant ?? "").toLowerCase().includes(q) ||
          (t.note ?? "").toLowerCase().includes(q) ||
          cat.includes(q)
        );
      })
      .sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
  }, [state.transactions, query, typeFilter, walletFilter, categoryFilter, monthFilter]);

  const totals = useMemo(() => {
    let income = 0, expense = 0;
    for (const t of filtered) {
      if (t.type === "income") income += t.amount;
      else if (t.type === "expense") expense += t.amount;
    }
    return { income, expense, net: income - expense };
  }, [filtered]);

  // group by date
  const groups = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const t of filtered) {
      const arr = map.get(t.date) ?? [];
      arr.push(t);
      map.set(t.date, arr);
    }
    return [...map.entries()];
  }, [filtered]);

  const activeFilters =
    (typeFilter !== "all" ? 1 : 0) + (walletFilter !== "all" ? 1 : 0) + (categoryFilter !== "all" ? 1 : 0) + (monthFilter !== "all" ? 1 : 0) + (query ? 1 : 0);

  const clearFilters = () => {
    setQuery(""); setTypeFilter("all"); setWalletFilter("all"); setCategoryFilter("all"); setMonthFilter("all");
  };

  const exportCSV = () => {
    downloadCSV(`ibadyet-transactions-${new Date().toISOString().slice(0, 10)}.csv`, transactionsToCSV(filtered, state));
    toast(`Exported ${filtered.length} transactions`);
  };

  const selectCls = "rounded-xl border border-pine-900/15 bg-white px-3 py-2 text-[11px] font-semibold text-pine-900 outline-none focus:border-pine-700";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] lg:text-2xl font-black text-pine-950 tracking-tight">Transactions</h1>
          <p className="text-[11.5px] text-ink-muted mt-0.5">Every peso in and out — searchable, filterable, exportable.</p>
        </div>
        <button onClick={exportCSV} className="flex items-center gap-1.5 rounded-2xl border border-pine-900/20 bg-white px-3.5 py-2.5 text-[11.5px] font-bold text-pine-900 hover:border-pine-700 transition-colors">
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-3 gap-2">
        <Card className="px-3 py-2.5">
          <p className="text-[8.5px] uppercase tracking-wider font-bold text-emerald-700">Income</p>
          <p className="text-[13px] sm:text-base font-black tabular-nums text-pine-950">{fmtPHP(totals.income)}</p>
        </Card>
        <Card className="px-3 py-2.5">
          <p className="text-[8.5px] uppercase tracking-wider font-bold text-rose-600">Expenses</p>
          <p className="text-[13px] sm:text-base font-black tabular-nums text-pine-950">{fmtPHP(totals.expense)}</p>
        </Card>
        <Card className="px-3 py-2.5">
          <p className="text-[8.5px] uppercase tracking-wider font-bold text-sky-800">Net</p>
          <p className={cx("text-[13px] sm:text-base font-black tabular-nums", totals.net >= 0 ? "text-emerald-600" : "text-rose-600")}>
            {totals.net >= 0 ? "+" : "−"}{fmtPHP(Math.abs(totals.net))}
          </p>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search merchant, note, category…"
            aria-label="Search transactions"
            className="w-full rounded-2xl border border-pine-900/15 bg-white pl-10 pr-9 py-2.5 text-xs outline-none focus:border-pine-700 focus:ring-2 focus:ring-pine-700/20"
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-pine-900">
              <X size={14} />
            </button>
          )}
        </div>

        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)} className={selectCls} aria-label="Filter by type">
          <option value="all">All types</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
          <option value="transfer">Transfers</option>
        </select>

        <select value={walletFilter} onChange={(e) => setWalletFilter(e.target.value)} className={selectCls} aria-label="Filter by wallet">
          <option value="all">All wallets</option>
          {state.wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>

        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className={selectCls} aria-label="Filter by category">
          <option value="all">All categories</option>
          {[...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          <option value="transfer">Transfer</option>
        </select>

        <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} className={selectCls} aria-label="Filter by month">
          <option value="all">All months</option>
          {months.map((mo) => <option key={mo} value={mo}>{mo}</option>)}
        </select>

        {activeFilters > 0 && (
          <button onClick={clearFilters} className="text-[11px] font-bold text-rose-600 hover:text-rose-700 underline underline-offset-2">
            Clear ({activeFilters})
          </button>
        )}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Inbox size={26} />}
          title="Nothing matches"
          hint={activeFilters > 0 ? "Try loosening your filters or search query." : "Add your first transaction with the + button."}
          action={activeFilters > 0 ? (
            <button onClick={clearFilters} className="text-xs font-bold text-pine-800 underline underline-offset-2">Clear all filters</button>
          ) : undefined}
        />
      ) : (
        <div className="space-y-4">
          {groups.map(([date, txs]) => {
            const dayTotal = txs.reduce((s, t) => s + (t.type === "expense" ? -t.amount : t.type === "income" ? t.amount : 0), 0);
            return (
              <div key={date}>
                <div className="flex items-center justify-between px-1 mb-1.5">
                  <p className="text-[10.5px] font-black uppercase tracking-[0.12em] text-pine-800/80">{fmtDate(date)}</p>
                  <p className={cx("text-[10px] font-bold tabular-nums", dayTotal >= 0 ? "text-emerald-700" : "text-rose-600")}>
                    {dayTotal >= 0 ? "+" : "−"}{fmtPHP(Math.abs(dayTotal))}
                  </p>
                </div>
                <Card className="p-2 divide-y divide-pine-900/[0.05]">
                  {txs.map((tx) => (
                    <div key={tx.id} className="flex items-center">
                      <div className="flex-1 min-w-0">
                        <TransactionRow tx={tx} wallets={state.wallets} onEdit={(t) => openQuickAdd(t.type, t)} />
                      </div>
                      <button
                        onClick={() => setConfirmDelete(tx.id)}
                        aria-label="Delete transaction"
                        className="p-2.5 mr-1 rounded-xl text-rose-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </Card>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-center text-[10px] text-ink-muted"><ArrowLeftRight className="inline mr-1" size={10} />{filtered.length} transaction{filtered.length === 1 ? "" : "s"} shown</p>

      {/* Delete confirm */}
      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete transaction">
        <p className="text-sm text-pine-950">Delete this transaction? Your wallet balances will be recalculated automatically.</p>
        <div className="flex gap-2 mt-4">
          <button onClick={() => setConfirmDelete(null)} className="flex-1 rounded-2xl border border-pine-900/20 py-3 text-xs font-bold text-pine-900">Cancel</button>
          <button
            onClick={() => { if (confirmDelete) { deleteTransaction(confirmDelete); toast("Transaction deleted"); } setConfirmDelete(null); }}
            className="flex-1 rounded-2xl bg-rose-600 text-white py-3 text-xs font-bold hover:bg-rose-700"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
