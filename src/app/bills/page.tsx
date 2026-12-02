"use client";

import { useMemo, useState } from "react";
import { Plus, Receipt, Check, Pencil, Trash2, Zap, ShieldCheck, BadgeCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, fmtPHP0, monthKey, monthLabel } from "@/lib/utils";
import { EXPENSE_CATEGORIES, categoryById, walletIcon } from "@/lib/categories";
import { Card, EmptyState, Modal, SectionHeader } from "@/components/ui";
import { format } from "date-fns";

export default function BillsPage() {
  const { state, payBill, addBill, updateBill, deleteBill, toast } = useStore();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const mk = monthKey();
  const today = new Date().getDate();

  const paidSet = useMemo(() => {
    const set = new Set<string>();
    for (const t of state.transactions) {
      if (t.billId && t.date.slice(0, 7) === mk) set.add(t.billId);
    }
    return set;
  }, [state.transactions, mk]);

  const bills = useMemo(
    () => [...state.bills].sort((a, b) => a.dueDay - b.dueDay),
    [state.bills]
  );
  const totalDue = bills.reduce((s, b) => s + b.amount, 0);
  const paidCount = bills.filter((b) => paidSet.has(b.id)).length;
  const paidSum = bills.filter((b) => paidSet.has(b.id)).reduce((s, b) => s + b.amount, 0);
  const remaining = totalDue - paidSum;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] lg:text-2xl font-black text-pine-950 tracking-tight">Bills &amp; Dues</h1>
          <p className="text-[11.5px] text-ink-muted mt-0.5">{monthLabel(mk)} · recurring payments, paid straight from the right wallet.</p>
        </div>
        <button onClick={() => setAdding(true)} className="flex items-center gap-1.5 rounded-2xl bg-pine-900 text-accent-bright px-4 py-2.5 text-[11.5px] font-black hover:bg-pine-800 transition-colors">
          <Plus size={14} strokeWidth={3} /> Add Bill
        </button>
      </div>

      {/* Month summary */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { label: "Total due", value: totalDue, sub: `${bills.length} bills` },
          { label: "Paid", value: paidSum, sub: `${paidCount}/${bills.length} settled` },
          { label: "Remaining", value: remaining, sub: remaining === 0 ? "All clear ✓" : "to pay" },
        ].map(({ label, value, sub }) => (
          <Card key={label} className="p-3 sm:p-4">
            <p className="text-[8.5px] sm:text-[9px] uppercase tracking-[0.16em] font-bold text-ink-muted">{label}</p>
            <p className="text-sm sm:text-lg font-black tabular-nums text-pine-950 mt-1">{fmtPHP0(value)}</p>
            <p className="text-[9px] text-ink-muted font-semibold">{sub}</p>
          </Card>
        ))}
      </div>

      {/* Bill list */}
      {bills.length === 0 ? (
        <EmptyState
          icon={<Receipt size={26} />}
          title="No recurring bills yet"
          hint="Add rent, Meralco, internet, Netflix — anything that bills you on a schedule — and never get surprised again."
          action={
            <button onClick={() => setAdding(true)} className="flex items-center gap-1.5 rounded-2xl bg-pine-900 text-accent-bright px-4 py-2.5 text-xs font-black">
              <Plus size={14} strokeWidth={3} /> Add your first bill
            </button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {bills.map((b) => {
            const cat = categoryById(b.categoryId);
            const CatIcon = cat.icon;
            const paid = paidSet.has(b.id);
            const wallet = state.wallets.find((w) => w.id === b.walletId);
            const WalletIcon = wallet ? walletIcon(wallet.icon) : null;
            const daysLeft = b.dueDay - today;
            return (
              <Card key={b.id} className={cx("p-3 sm:p-4 flex items-center gap-3", paid && "opacity-80")}>
                <div className={cx(
                  "w-12 h-12 rounded-2xl flex flex-col items-center justify-center leading-none shrink-0",
                  paid ? "bg-emerald-100 text-emerald-700" : daysLeft < 0 ? "bg-rose-100 text-rose-700" : daysLeft <= 3 ? "bg-amber-100 text-amber-800" : "bg-pine-900/5 text-pine-800"
                )}>
                  {paid ? <BadgeCheck size={22} /> : <><span className="text-base font-black">{b.dueDay}</span><span className="text-[7px] font-bold uppercase">{format(new Date(), "MMM")}</span></>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="font-extrabold text-pine-950 text-[12.5px]">{b.name}</p>
                    {b.autopay && <span className="inline-flex items-center gap-0.5 text-[8px] font-black uppercase tracking-wider bg-sky-100 text-sky-800 rounded-full px-1.5 py-0.5"><Zap size={8} /> Auto</span>}
                  </div>
                  <p className="text-[9.5px] text-ink-muted mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1"><CatIcon size={10} style={{ color: cat.color }} />{cat.name}</span>
                    {wallet && WalletIcon && <span className="inline-flex items-center gap-1">· <WalletIcon size={10} />{wallet.name}</span>}
                    {!paid && <span className={cx("font-bold", daysLeft < 0 ? "text-rose-600" : "text-ink-muted")}>· {daysLeft < 0 ? `${-daysLeft}d overdue` : daysLeft === 0 ? "due today" : `in ${daysLeft}d`}</span>}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[13px] sm:text-sm font-black tabular-nums text-pine-950">{fmtPHP0(b.amount)}</p>
                  {paid ? (
                    <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-emerald-700 mt-1"><Check size={11} strokeWidth={4} /> Paid</span>
                  ) : (
                    <button
                      onClick={() => { payBill(b.id); toast(`${b.name} paid from ${wallet?.name ?? "wallet"}`); }}
                      className="mt-1 inline-flex items-center gap-1 rounded-lg bg-pine-900 text-accent-bright text-[9.5px] font-black px-2.5 py-1.5 hover:bg-pine-800 transition-colors"
                    >
                      <Check size={10} strokeWidth={4} /> Pay now
                    </button>
                  )}
                </div>
                <div className="hidden sm:flex flex-col gap-1 shrink-0">
                  <button onClick={() => setEditing(b.id)} aria-label="Edit bill" className="p-2 rounded-lg text-pine-800 hover:bg-pine-900/5"><Pencil size={13} /></button>
                  <button onClick={() => setDeleting(b.id)} aria-label="Delete bill" className="p-2 rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 size={13} /></button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add bill on mobile: extra bottom edit/delete handled inline on sm+; on phones show edit/delete via long cards too */}
      <p className="flex items-start gap-2 text-[10.5px] text-ink-muted px-1"><ShieldCheck size={13} className="shrink-0 mt-0.5 text-emerald-600" /> Tapping “Pay now” records the payment as an expense transaction from the selected wallet and marks the bill settled for {format(new Date(), "MMMM")}.</p>

      {/* Mobile edit/delete for bills (since actions hidden on xs) */}
      {bills.length > 0 && (
        <div className="sm:hidden flex flex-wrap gap-2">
          {bills.map((b) => (
            <span key={b.id} className="inline-flex items-center gap-1 text-[10px] font-bold text-pine-800 bg-white border border-pine-900/12 rounded-full pl-2.5 pr-1 py-1">
              {b.name}
              <button onClick={() => setEditing(b.id)} aria-label={`Edit ${b.name}`} className="p-1.5 rounded-full hover:bg-pine-900/5"><Pencil size={11} /></button>
              <button onClick={() => setDeleting(b.id)} aria-label={`Delete ${b.name}`} className="p-1.5 rounded-full text-rose-500 hover:bg-rose-50"><Trash2 size={11} /></button>
            </span>
          ))}
        </div>
      )}

      {adding && <BillFormModal onClose={() => setAdding(false)} onSubmit={(data) => { addBill(data); toast("Bill added"); setAdding(false); }} />}
      {editing && (
        <BillFormModal
          bill={state.bills.find((b) => b.id === editing) ?? null}
          onClose={() => setEditing(null)}
          onSubmit={(data) => { updateBill(editing, data); toast("Bill updated"); setEditing(null); }}
        />
      )}

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete bill">
        <p className="text-sm text-pine-950">Remove this recurring bill? Past payments stay in your transaction history.</p>
        <div className="flex gap-2 mt-4">
          <button onClick={() => setDeleting(null)} className="flex-1 rounded-2xl border border-pine-900/20 py-3 text-xs font-bold text-pine-900">Cancel</button>
          <button onClick={() => { if (deleting) { deleteBill(deleting); toast("Bill deleted"); } setDeleting(null); }} className="flex-1 rounded-2xl bg-rose-600 text-white py-3 text-xs font-bold hover:bg-rose-700">Delete</button>
        </div>
      </Modal>
    </div>
  );
}

function BillFormModal({
  bill, onClose, onSubmit,
}: {
  bill?: import("@/lib/types").Bill | null;
  onClose: () => void;
  onSubmit: (data: Omit<import("@/lib/types").Bill, "id" | "createdAt">) => void;
}) {
  const { state } = useStore();
  const [name, setName] = useState(bill?.name ?? "");
  const [amount, setAmount] = useState(bill ? String(bill.amount) : "");
  const [categoryId, setCategoryId] = useState(bill?.categoryId ?? "bills");
  const [dueDay, setDueDay] = useState(bill ? String(bill.dueDay) : "1");
  const [walletId, setWalletId] = useState(bill?.walletId ?? state.wallets[0]?.id ?? "");
  const [autopay, setAutopay] = useState(bill?.autopay ?? false);
  const [error, setError] = useState("");

  const inputCls = "w-full rounded-xl border border-pine-900/15 bg-white px-3 py-2.5 text-sm outline-none focus:border-pine-700";

  return (
    <Modal open onClose={onClose} title={bill ? "Edit Bill" : "New Recurring Bill"}>
      <div className="space-y-3">
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Bill name</label>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Meralco Electricity" className={cx(inputCls, "mt-1")} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Amount (₱)</label>
            <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1,500" className={cx(inputCls, "mt-1 tabular-nums")} />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Due day (1–31)</label>
            <input inputMode="numeric" value={dueDay} onChange={(e) => setDueDay(e.target.value)} placeholder="10" className={cx(inputCls, "mt-1 tabular-nums")} />
          </div>
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Category</label>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={cx(inputCls, "mt-1")}>
            {EXPENSE_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Pay from</label>
          <select value={walletId} onChange={(e) => setWalletId(e.target.value)} className={cx(inputCls, "mt-1")}>
            {state.wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2.5 rounded-2xl border border-pine-900/12 px-3 py-2.5 cursor-pointer select-none">
          <input type="checkbox" checked={autopay} onChange={(e) => setAutopay(e.target.checked)} className="w-4 h-4 accent-[#123f31]" />
          <span className="text-[11px] font-bold text-pine-900">Auto-pay enabled <span className="block text-[9px] font-medium text-ink-muted normal-case">Flag for automatic payment (informational; actual auto-debit happens at your bank)</span></span>
        </label>
        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
        <button
          onClick={() => {
            const val = parseFloat(amount.replace(/,/g, ""));
            const day = parseInt(dueDay, 10);
            if (!name.trim() || !Number.isFinite(val) || val <= 0) { setError("Name the bill and enter a valid amount."); return; }
            if (!Number.isInteger(day) || day < 1 || day > 31) { setError("Due day must be between 1 and 31."); return; }
            onSubmit({ name: name.trim(), amount: Math.round(val * 100) / 100, categoryId, dueDay: day, walletId: walletId || undefined, autopay });
          }}
          className="w-full rounded-2xl bg-pine-900 text-accent-bright font-bold text-sm py-3.5 hover:bg-pine-800 transition-colors"
        >
          {bill ? "Save changes" : "Add bill"}
        </button>
      </div>
    </Modal>
  );
}
