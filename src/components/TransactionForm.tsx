"use client";

import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, categoryById } from "@/lib/categories";
import { cx, todayISO } from "@/lib/utils";
import type { TxType } from "@/lib/types";

export default function TransactionForm({ onDone }: { onDone?: () => void }) {
  const { state, addTransaction, updateTransaction, quickAdd, closeQuickAdd, toast } = useStore();
  const editing = quickAdd.edit;

  const [type, setType] = useState<TxType>(editing?.type ?? quickAdd.type);
  const [amount, setAmount] = useState(editing ? String(editing.amount) : "");
  const [categoryId, setCategoryId] = useState(
    editing?.categoryId ?? (quickAdd.type === "income" ? "salary" : "food")
  );
  const [walletId, setWalletId] = useState(editing?.walletId ?? state.wallets[0]?.id ?? "");
  const [toWalletId, setToWalletId] = useState(editing?.toWalletId ?? "");
  const [merchant, setMerchant] = useState(editing?.merchant ?? "");
  const [note, setNote] = useState(editing?.note ?? "");
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [error, setError] = useState("");

  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  useEffect(() => {
    if (type !== "transfer" && !categories.some((c) => c.id === categoryId)) {
      setCategoryId(categories[0]?.id ?? "others");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  useEffect(() => {
    if (!toWalletId) {
      const other = state.wallets.find((w) => w.id !== walletId);
      if (other) setToWalletId(other.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walletId]);

  const numericAmount = parseFloat(amount.replace(/,/g, ""));
  const valid =
    Number.isFinite(numericAmount) &&
    numericAmount > 0 &&
    !!walletId &&
    (type !== "transfer" || (!!toWalletId && toWalletId !== walletId));

  const quickAmounts = useMemo(() => [100, 500, 1000, 5000], []);

  const submit = () => {
    if (!valid) {
      setError(
        type === "transfer" && toWalletId === walletId
          ? "Choose two different wallets for a transfer."
          : "Enter an amount greater than zero and pick a wallet."
      );
      return;
    }
    const payload = {
      type,
      amount: Math.round(numericAmount * 100) / 100,
      categoryId: type === "transfer" ? "transfer" : categoryId,
      walletId,
      toWalletId: type === "transfer" ? toWalletId : undefined,
      merchant: merchant.trim() || undefined,
      note: note.trim() || undefined,
      date,
    };
    if (editing) {
      // preserve goal/bill linkage when editing
      updateTransaction(editing.id, {
        ...payload,
        categoryId: editing.goalId ? editing.categoryId : payload.categoryId,
      });
      toast("Transaction updated");
    } else {
      addTransaction(payload);
      toast(type === "income" ? "Income added" : type === "transfer" ? "Transfer recorded" : "Expense added");
    }
    closeQuickAdd();
    onDone?.();
  };

  const inputCls =
    "w-full rounded-xl border border-pine-900/15 bg-white px-3 py-2.5 text-sm text-pine-950 placeholder:text-ink-muted/60 outline-none focus:border-pine-700 focus:ring-2 focus:ring-pine-700/20 transition";

  return (
    <div>
      {/* Type segmented control */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-pine-900/[0.06] mb-4">
        {(["expense", "income", "transfer"] as TxType[]).map((tOpt) => (
          <button
            key={tOpt}
            onClick={() => setType(tOpt)}
            className={cx(
              "py-2 rounded-xl text-xs font-bold uppercase tracking-wide transition-all",
              type === tOpt
                ? tOpt === "expense"
                  ? "bg-white text-rose-600 shadow-sm"
                  : tOpt === "income"
                    ? "bg-white text-emerald-600 shadow-sm"
                    : "bg-white text-sky-700 shadow-sm"
                : "text-pine-800/60 hover:text-pine-900"
            )}
          >
            {tOpt}
          </button>
        ))}
      </div>

      {/* Amount */}
      <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-1">Amount (₱)</label>
      <div className="flex items-center gap-2 rounded-2xl border border-pine-900/15 bg-white px-4 py-3 focus-within:border-pine-700 focus-within:ring-2 focus-within:ring-pine-700/20 transition">
        <span className="text-2xl font-extrabold text-pine-800">₱</span>
        <input
          autoFocus
          inputMode="decimal"
          value={amount}
          onChange={(e) => { setAmount(e.target.value); setError(""); }}
          placeholder="0.00"
          aria-label="Amount in pesos"
          className="w-full text-2xl font-extrabold tabular-nums outline-none bg-transparent text-pine-950 placeholder:text-pine-900/20"
        />
      </div>
      <div className="flex gap-1.5 mt-2">
        {quickAmounts.map((q) => (
          <button
            key={q}
            onClick={() => setAmount(String(q))}
            className="px-2.5 py-1 text-[11px] font-semibold rounded-full bg-pine-900/5 text-pine-800 hover:bg-pine-900/10 transition-colors"
          >
            +{q.toLocaleString()}
          </button>
        ))}
      </div>

      {/* Category grid (not for transfers) */}
      {type !== "transfer" && (
        <>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted mt-4 mb-1">Category</label>
          <div className="grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto pr-0.5">
            {categories.map((c) => {
              const Icon = c.icon;
              const active = categoryId === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setCategoryId(c.id)}
                  className={cx(
                    "flex flex-col items-center gap-1 py-2 px-1 rounded-2xl border text-center transition-all",
                    active
                      ? "border-pine-700 bg-pine-900 text-limey shadow-md scale-[1.02]"
                      : "border-pine-900/10 bg-white text-pine-900 hover:border-pine-700/40"
                  )}
                >
                  <Icon size={17} strokeWidth={2} />
                  <span className={cx("text-[9px] leading-tight font-semibold", active ? "text-limey" : "text-pine-800")}>
                    {c.name}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Wallets */}
      <div className={cx("grid gap-3 mt-4", type === "transfer" ? "grid-cols-2" : "grid-cols-1")}>
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-1">
            {type === "transfer" ? "From" : "Wallet"}
          </label>
          <select value={walletId} onChange={(e) => setWalletId(e.target.value)} className={inputCls}>
            {state.wallets.length === 0 && <option value="">No wallets yet</option>}
            {state.wallets.map((w) => (
              <option key={w.id} value={w.id}>{w.icon === "banknote" ? "💵" : w.type === "bank" ? "🏦" : "📱"} {w.name}</option>
            ))}
          </select>
        </div>
        {type === "transfer" && (
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-1">To</label>
            <select value={toWalletId} onChange={(e) => setToWalletId(e.target.value)} className={inputCls}>
              {state.wallets.filter((w) => w.id !== walletId).map((w) => (
                <option key={w.id} value={w.id}>{w.type === "cash" ? "💵" : w.type === "bank" ? "🏦" : "📱"} {w.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Date / merchant / note */}
      <div className="grid grid-cols-2 gap-3 mt-3">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-1">Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-1">
            {type === "income" ? "Source" : "Merchant"}
          </label>
          <input value={merchant} onChange={(e) => setMerchant(e.target.value)} placeholder={type === "income" ? "e.g. Payroll" : "e.g. Jollibee"} className={inputCls} />
        </div>
      </div>
      <div className="mt-3">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-1">Note</label>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note…" className={inputCls} />
      </div>

      {error && <p className="mt-3 text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{error}</p>}

      <button
        onClick={submit}
        className="mt-4 w-full flex items-center justify-center gap-2 rounded-2xl bg-pine-900 text-limey font-bold text-sm py-3.5 hover:bg-pine-800 active:scale-[0.99] transition shadow-lg shadow-pine-900/20"
      >
        <Check size={18} strokeWidth={3} />
        {editing ? "Save changes" : type === "income" ? "Add income" : type === "transfer" ? "Record transfer" : "Add expense"}
      </button>
      <p className="mt-2 text-center text-[10px] text-ink-muted">
        Saved on this device · {categoryById(type === "transfer" ? "transfer" : categoryId).name}
      </p>
    </div>
  );
}
