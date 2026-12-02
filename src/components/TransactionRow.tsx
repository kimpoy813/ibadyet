"use client";

import { ArrowLeftRight, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { categoryById } from "@/lib/categories";
import { cx, fmtDateShort, fmtPHP } from "@/lib/utils";
import type { Transaction, Wallet } from "@/lib/types";

export default function TransactionRow({
  tx,
  wallets,
  onEdit,
}: {
  tx: Transaction;
  wallets: Wallet[];
  onEdit?: (tx: Transaction) => void;
}) {
  const cat = categoryById(tx.categoryId);
  const Icon = cat.icon;
  const wallet = wallets.find((w) => w.id === tx.walletId);
  const toWallet = tx.toWalletId ? wallets.find((w) => w.id === tx.toWalletId) : undefined;

  const isIncome = tx.type === "income";
  const isTransfer = tx.type === "transfer";

  return (
    <button
      onClick={() => onEdit?.(tx)}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-pine-900/[0.04] active:bg-pine-900/[0.06] transition-colors text-left group"
      aria-label={`Edit transaction ${cat.name}`}
    >
      <span
        className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${cat.color}1f`, color: cat.color }}
      >
        <Icon size={18} strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-pine-950 truncate leading-tight">
          {tx.merchant || cat.name}
        </span>
        <span className="block text-[10.5px] text-ink-muted truncate mt-0.5">
          {fmtDateShort(tx.date)} · {isTransfer ? `${wallet?.name ?? "?"} → ${toWallet?.name ?? "?"}` : wallet?.name ?? "?"}
          {tx.note ? ` · ${tx.note}` : ""}
        </span>
      </span>
      <span className="flex items-center gap-1.5 shrink-0">
        <span
          className={cx(
            "text-[13px] font-bold tabular-nums",
            isIncome ? "text-emerald-600" : isTransfer ? "text-sky-700" : "text-pine-950"
          )}
        >
          {isIncome ? "+" : isTransfer ? "" : "−"}{fmtPHP(tx.amount)}
        </span>
        <span className={cx(
          "hidden sm:flex w-5 h-5 items-center justify-center rounded-full",
          isIncome ? "bg-emerald-50 text-emerald-600" : isTransfer ? "bg-sky-50 text-sky-700" : "bg-rose-50 text-rose-500"
        )}>
          {isIncome ? <ArrowDownLeft size={12} strokeWidth={2.5} /> : isTransfer ? <ArrowLeftRight size={11} strokeWidth={2.5} /> : <ArrowUpRight size={12} strokeWidth={2.5} />}
        </span>
      </span>
    </button>
  );
}
