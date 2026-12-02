"use client";

import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, PieChart, AlertTriangle, TrendingDown, Wallet2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, fmtPHP0, monthKey, monthLabel, spentInCategory } from "@/lib/utils";
import { EXPENSE_CATEGORIES, categoryById } from "@/lib/categories";
import { Card, EmptyState, Modal, ProgressBar, SectionHeader } from "@/components/ui";

export default function BudgetsPage() {
  const { state, setBudget, deleteBudget, toast } = useStore();
  const [editing, setEditing] = useState<{ categoryId: string; limit: number } | null>(null);
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const mk = monthKey();

  const budgeted = state.budgets.map((b) => ({ ...b, spent: spentInCategory(state, b.categoryId, mk) }));
  const totalLimit = budgeted.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgeted.reduce((s, b) => s + b.spent, 0);
  const overallPct = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;
  const over = budgeted.filter((b) => b.spent > b.limit);

  const unbudgeted = EXPENSE_CATEGORIES.filter((c) => !state.budgets.some((b) => b.categoryId === c.id));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] lg:text-2xl font-black text-pine-950 tracking-tight">Monthly Budgets</h1>
          <p className="text-[11.5px] text-ink-muted mt-0.5">{monthLabel(mk)} · envelope-style limits per category, tracked live.</p>
        </div>
        <button onClick={() => setAdding(true)} disabled={unbudgeted.length === 0} className="flex items-center gap-1.5 rounded-2xl bg-pine-900 text-accent-bright px-4 py-2.5 text-[11.5px] font-black hover:bg-pine-800 disabled:opacity-40 transition-colors">
          <Plus size={14} strokeWidth={3} /> New Budget
        </button>
      </div>

      {/* Overview hero */}
      <Card className="p-5 bg-gradient-to-br from-pine-900 to-pine-950 text-white border-pine-800">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex-1">
            <p className="text-[9.5px] uppercase tracking-[0.22em] text-accent-bright/90 font-bold flex items-center gap-1.5"><PieChart size={12} /> Total budgeted</p>
            <p className="text-3xl font-black tabular-nums mt-1">{fmtPHP0(totalSpent)} <span className="text-base text-white/50 font-bold">/ {fmtPHP0(totalLimit)}</span></p>
            <div className="mt-3">
              <ProgressBar pct={overallPct} tone="lime" className="bg-white/15" />
              <p className="text-[10px] text-white/60 mt-1.5 tabular-nums">{overallPct.toFixed(0)}% used · {fmtPHP0(Math.max(0, totalLimit - totalSpent))} remaining</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:w-56 shrink-0">
            <div className="rounded-2xl bg-black/25 border border-white/10 p-3">
              <AlertTriangle size={14} className={cx(over.length > 0 ? "text-amber-400" : "text-white/30")} />
              <p className="text-lg font-black mt-1 leading-none">{over.length}</p>
              <p className="text-[9px] uppercase tracking-wider text-white/55 font-bold mt-1">Over budget</p>
            </div>
            <div className="rounded-2xl bg-black/25 border border-white/10 p-3">
              <TrendingDown size={14} className="text-accent-bright" />
              <p className="text-lg font-black tabular-nums mt-1 leading-none">{budgeted.length}</p>
              <p className="text-[9px] uppercase tracking-wider text-white/55 font-bold mt-1">Active envelopes</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Budget list */}
      {budgeted.length === 0 ? (
        <EmptyState
          icon={<Wallet2 size={26} />}
          title="No budgets set yet"
          hint="Create envelopes for your top spending categories — food, groceries, transport — and watch them fill up as you spend."
          action={
            <button onClick={() => setAdding(true)} className="flex items-center gap-1.5 rounded-2xl bg-pine-900 text-accent-bright px-4 py-2.5 text-xs font-black">
              <Plus size={14} strokeWidth={3} /> Add your first budget
            </button>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {budgeted.sort((a, b) => (b.spent / b.limit) - (a.spent / a.limit)).map((b) => {
            const cat = categoryById(b.categoryId);
            const Icon = cat.icon;
            const pct = b.limit > 0 ? (b.spent / b.limit) * 100 : 0;
            const remaining = b.limit - b.spent;
            const status = pct >= 100 ? "over" : pct >= 80 ? "warn" : "ok";
            return (
              <Card key={b.id} className={cx("p-4 transition-shadow", status === "over" && "ring-1 ring-rose-300")}>
                <div className="flex items-start gap-3">
                  <span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${cat.color}1f`, color: cat.color }}>
                    <Icon size={20} strokeWidth={2} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-extrabold text-pine-950 text-[13px] truncate">{cat.name}</p>
                      <span className={cx(
                        "text-[8.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0",
                        status === "over" ? "bg-rose-100 text-rose-700" : status === "warn" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"
                      )}>
                        {status === "over" ? "Over" : status === "warn" ? "Almost" : "On track"}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 mt-1">
                      <p className="text-sm font-black tabular-nums text-pine-950">{fmtPHP0(b.spent)} <span className="text-[10px] text-ink-muted font-bold">of {fmtPHP0(b.limit)}</span></p>
                      <p className={cx("text-[10px] tabular-nums font-bold", remaining >= 0 ? "text-emerald-700" : "text-rose-600")}>
                        {remaining >= 0 ? `${fmtPHP0(remaining)} left` : `${fmtPHP0(-remaining)} over`}
                      </p>
                    </div>
                    <ProgressBar pct={pct} className="mt-2" />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-1 mt-2.5 pt-2.5 border-t border-pine-900/[0.06]">
                  <button onClick={() => setEditing({ categoryId: b.categoryId, limit: b.limit })} aria-label="Edit budget" className="p-2 rounded-lg text-pine-800 hover:bg-pine-900/5 transition-colors">
                    <Pencil size={13} />
                  </button>
                  <button onClick={() => setDeletingId(b.id)} aria-label="Delete budget" className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors">
                    <Trash2 size={13} />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-[10px] text-ink-muted px-1">Tip: budgets reset automatically every calendar month. Savings contributions are excluded from category spending.</p>

      {/* Add budget */}
      <BudgetModal
        open={adding}
        onClose={() => setAdding(false)}
        title="New Monthly Budget"
        categories={unbudgeted}
        onSubmit={(categoryId, limit) => { setBudget(categoryId, limit); toast("Budget created"); setAdding(false); }}
      />
      {/* Edit budget */}
      {editing && (
        <BudgetModal
          open
          onClose={() => setEditing(null)}
          title={`Edit: ${categoryById(editing.categoryId).name}`}
          categories={[categoryById(editing.categoryId)]}
          fixedCategoryId={editing.categoryId}
          initialLimit={editing.limit}
          onSubmit={(categoryId, limit) => { setBudget(categoryId, limit); toast("Budget updated"); setEditing(null); }}
        />
      )}

      {/* Delete confirm */}
      <Modal open={!!deletingId} onClose={() => setDeletingId(null)} title="Delete budget">
        <p className="text-sm text-pine-950">Remove this spending envelope? Your transactions stay untouched.</p>
        <div className="flex gap-2 mt-4">
          <button onClick={() => setDeletingId(null)} className="flex-1 rounded-2xl border border-pine-900/20 py-3 text-xs font-bold text-pine-900">Cancel</button>
          <button
            onClick={() => { if (deletingId) { deleteBudget(deletingId); toast("Budget deleted"); } setDeletingId(null); }}
            className="flex-1 rounded-2xl bg-rose-600 text-white py-3 text-xs font-bold hover:bg-rose-700"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}

function BudgetModal({
  open, onClose, title, categories, fixedCategoryId, initialLimit, onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  categories: Array<{ id: string; name: string }>;
  fixedCategoryId?: string;
  initialLimit?: number;
  onSubmit: (categoryId: string, limit: number) => void;
}) {
  const [categoryId, setCategoryId] = useState(fixedCategoryId ?? categories[0]?.id ?? "");
  const [limit, setLimit] = useState(initialLimit ? String(initialLimit) : "");
  const [error, setError] = useState("");

  const effectiveCategory = fixedCategoryId ?? categoryId;

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="space-y-3">
        {!fixedCategoryId && (
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Category</label>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full mt-1 rounded-xl border border-pine-900/15 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:border-pine-700">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Monthly limit (₱)</label>
          <input autoFocus inputMode="decimal" value={limit} onChange={(e) => { setLimit(e.target.value); setError(""); }} placeholder="e.g. 5000" className="w-full mt-1 rounded-xl border border-pine-900/15 bg-white px-3 py-2.5 text-lg font-bold tabular-nums outline-none focus:border-pine-700 focus:ring-2 focus:ring-pine-700/20" />
        </div>
        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
        <button
          onClick={() => {
            const val = parseFloat(limit.replace(/,/g, ""));
            if (!effectiveCategory || !Number.isFinite(val) || val <= 0) { setError("Enter a limit above zero."); return; }
            onSubmit(effectiveCategory, Math.round(val * 100) / 100);
          }}
          className="w-full rounded-2xl bg-pine-900 text-accent-bright font-bold text-sm py-3.5 hover:bg-pine-800 transition-colors"
        >
          Save budget
        </button>
      </div>
    </Modal>
  );
}
