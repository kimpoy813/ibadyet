"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus, Smartphone, Banknote, Landmark, RefreshCw, ShieldCheck, Pencil, Trash2,
  ChevronDown, Check, Link2, Wallet as WalletIcon, Loader2, Building2, Info,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, fmtPHP, fmtPHP0 } from "@/lib/utils";
import { WALLET_ICONS, walletIcon } from "@/lib/categories";
import { Card, EmptyState, Modal, SectionHeader } from "@/components/ui";
import type { Wallet, WalletType } from "@/lib/types";

const COLOR_CHOICES = ["#0b84f3", "#00b140", "#ee4d2d", "#f59e0b", "#1e3a8a", "#c8102e", "#ff6600", "#0d9488", "#8b5cf6", "#ec4899"];

const PROVIDERS = [
  { name: "GCash", type: "ewallet" as WalletType, color: "#0b84f3", icon: "smartphone", hint: "Mobile number linked to GCash" },
  { name: "Maya", type: "ewallet" as WalletType, color: "#00b140", icon: "smartphone", hint: "Mobile number linked to Maya" },
  { name: "GrabPay", type: "ewallet" as WalletType, color: "#00b14f", icon: "smartphone", hint: "Mobile number linked to GrabPay" },
  { name: "ShopeePay", type: "ewallet" as WalletType, color: "#ee4d2d", icon: "smartphone", hint: "Mobile number linked to ShopeePay" },
  { name: "BDO", type: "bank" as WalletType, color: "#1e3a8a", icon: "landmark", hint: "Account number (10-digit)" },
  { name: "BPI", type: "bank" as WalletType, color: "#c8102e", icon: "landmark", hint: "Account number" },
  { name: "UnionBank", type: "bank" as WalletType, color: "#ff6600", icon: "landmark", hint: "Account number" },
  { name: "Metrobank", type: "bank" as WalletType, color: "#0033a0", icon: "building", hint: "Account number" },
  { name: "GoTyme", type: "bank" as WalletType, color: "#d4a017", icon: "building", hint: "Account number" },
];

function timeAgo(iso?: string | null) {
  if (!iso) return "never synced";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "synced just now";
  if (mins < 60) return `synced ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `synced ${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `synced ${days}d ago`;
}

export default function WalletsPage() {
  const { state, balances, addWallet, updateWallet, deleteWallet, syncWallet, toast, openQuickAdd } = useStore();
  const [linkOpen, setLinkOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [editing, setEditing] = useState<Wallet | null>(null);
  const [deleting, setDeleting] = useState<Wallet | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const groups = useMemo(() => {
    const g: Array<{ type: WalletType; label: string; icon: typeof Smartphone; items: Wallet[] }> = [
      { type: "ewallet", label: "E-Wallets", icon: Smartphone, items: state.wallets.filter((w) => w.type === "ewallet") },
      { type: "cash", label: "Cash on Hand", icon: Banknote, items: state.wallets.filter((w) => w.type === "cash") },
      { type: "bank", label: "Bank Accounts", icon: Landmark, items: state.wallets.filter((w) => w.type === "bank") },
    ];
    return g;
  }, [state.wallets]);

  const totals = useMemo(() => {
    const t = { ewallet: 0, cash: 0, bank: 0 } as Record<WalletType, number>;
    for (const w of state.wallets) t[w.type] += balances[w.id] ?? 0;
    return t;
  }, [state.wallets, balances]);

  const handleSync = (id: string, name: string) => {
    setSyncingId(id);
    window.setTimeout(() => {
      syncWallet(id);
      setSyncingId(null);
      toast(`${name} balance refreshed`);
    }, 1400);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] lg:text-2xl font-black text-pine-950 tracking-tight">My Wallets</h1>
          <p className="text-[11.5px] text-ink-muted mt-0.5">Every peso across your e-wallets, banks and pocket cash — one ledger.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => openQuickAdd("transfer")} className="flex items-center gap-1.5 rounded-2xl border border-pine-900/20 bg-white px-3.5 py-2.5 text-[11.5px] font-bold text-pine-900 hover:border-pine-700 transition-colors">
            <RefreshCw size={14} /> Transfer
          </button>
          <button onClick={() => setLinkOpen(true)} className="flex items-center gap-1.5 rounded-2xl bg-pine-900 text-accent-bright px-4 py-2.5 text-[11.5px] font-black hover:bg-pine-800 transition-colors shadow-lg shadow-pine-900/20">
            <Link2 size={14} strokeWidth={2.5} /> Link Wallet
          </button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { label: "E-Wallets", value: totals.ewallet, icon: Smartphone, tint: "text-sky-600 bg-sky-50" },
          { label: "Cash on Hand", value: totals.cash, icon: Banknote, tint: "text-amber-600 bg-amber-50" },
          { label: "Banks", value: totals.bank, icon: Landmark, tint: "text-indigo-600 bg-indigo-50" },
        ].map(({ label, value, icon: Icon, tint }) => (
          <Card key={label} className="p-3 sm:p-4">
            <span className={cx("inline-flex w-8 h-8 rounded-xl items-center justify-center", tint)}><Icon size={16} /></span>
            <p className="mt-2 text-[8.5px] sm:text-[9px] uppercase tracking-[0.16em] font-bold text-ink-muted leading-tight">{label}</p>
            <p className="text-sm sm:text-lg font-black tabular-nums text-pine-950 leading-tight mt-0.5">{fmtPHP0(value)}</p>
          </Card>
        ))}
      </div>

      {state.wallets.length === 0 && (
        <EmptyState
          icon={<WalletIcon size={26} />}
          title="No wallets connected yet"
          hint="Link your GCash, Maya or bank account — or add cash on hand to start tracking everything in one place."
          action={
            <button onClick={() => setLinkOpen(true)} className="flex items-center gap-1.5 rounded-2xl bg-pine-900 text-accent-bright px-4 py-2.5 text-xs font-black">
              <Plus size={14} strokeWidth={3} /> Link your first wallet
            </button>
          }
        />
      )}

      {/* Groups */}
      {groups.filter((g) => g.items.length > 0).map(({ type, label, items }) => (
        <section key={type}>
          <SectionHeader title={label} />
          <div className="grid sm:grid-cols-2 gap-3">
            {items.map((w) => {
              const Icon = walletIcon(w.icon);
              const bal = balances[w.id] ?? 0;
              const syncing = syncingId === w.id;
              return (
                <Card key={w.id} className="relative overflow-hidden p-4">
                  <div aria-hidden className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: w.color }} />
                  <div className="flex items-start gap-3 pl-1">
                    <span className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-inner" style={{ backgroundColor: w.color }}>
                      <Icon size={22} strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="font-extrabold text-pine-950 text-[13px] truncate">{w.name}</p>
                        {w.linked && <ShieldCheck size={13} className="text-emerald-600 shrink-0" aria-label="Securely linked" />}
                      </div>
                      <p className="text-[10px] text-ink-muted truncate mt-0.5">
                        {w.linked
                          ? <>{w.maskedNumber ? `${w.maskedNumber} · ` : ""}{timeAgo(w.lastSync)}</>
                          : "Manual tracking"}
                      </p>
                      <p className="text-xl font-black tabular-nums text-pine-950 mt-2 leading-none">{fmtPHP(bal)}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-1 mt-3 pt-3 border-t border-pine-900/[0.07]">
                    {w.linked && (
                      <button
                        onClick={() => handleSync(w.id, w.name)}
                        className="flex items-center gap-1 text-[10px] font-bold text-pine-700 hover:text-pine-900 px-2 py-1.5 rounded-lg hover:bg-pine-900/5 transition-colors disabled:opacity-60"
                        disabled={syncing}
                      >
                        <RefreshCw size={12} className={syncing ? "animate-spin" : ""} />
                        {syncing ? "Syncing…" : "Sync"}
                      </button>
                    )}
                    <button onClick={() => setEditing(w)} aria-label={`Edit ${w.name}`} className="p-2 rounded-lg text-pine-800 hover:bg-pine-900/5 transition-colors">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => setDeleting(w)} aria-label={`Delete ${w.name}`} className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      ))}

      <p className="flex items-start gap-2 text-[10.5px] text-ink-muted leading-snug px-1">
        <Info size={13} className="shrink-0 mt-0.5" />
        Linking uses a secure read-only handshake. In this build, balances sync from a local demo ledger; production linking to GCash/Maya/banks requires BSP-regulated aggregator credentials.
      </p>

      {/* Delete confirm */}
      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Remove wallet">
        <p className="text-sm text-pine-950">Remove <b>{deleting?.name}</b> and its transaction history from this device? This cannot be undone.</p>
        <div className="flex gap-2 mt-4">
          <button onClick={() => setDeleting(null)} className="flex-1 rounded-2xl border border-pine-900/20 py-3 text-xs font-bold text-pine-900">Cancel</button>
          <button
            onClick={() => { if (deleting) { deleteWallet(deleting.id); toast(`${deleting.name} removed`); } setDeleting(null); }}
            className="flex-1 rounded-2xl bg-rose-600 text-white py-3 text-xs font-bold hover:bg-rose-700"
          >
            Remove
          </button>
        </div>
      </Modal>

      {editing && (
        <WalletFormModal
          title="Edit Wallet"
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={(patch) => { updateWallet(editing.id, patch); toast("Wallet updated"); setEditing(null); }}
        />
      )}

      <LinkWalletModal open={linkOpen} onClose={() => setLinkOpen(false)} onAdd={addWallet} onToast={toast} />

      {customOpen && (
        <WalletFormModal
          title="Add Custom Wallet"
          onClose={() => setCustomOpen(false)}
          onSave={(patch) => {
            addWallet(patch as Omit<Wallet, "id" | "createdAt">);
            toast("Wallet added");
            setCustomOpen(false);
          }}
        />
      )}

      <button
        onClick={() => setCustomOpen(true)}
        className="fixed z-30 bottom-24 lg:bottom-8 right-4 sm:right-8 flex items-center gap-2 rounded-2xl bg-white border border-pine-900/15 shadow-xl px-4 py-2.5 text-[11px] font-bold text-pine-900 hover:border-pine-700 transition-all"
      >
        <Plus size={14} strokeWidth={3} /> Add custom wallet
      </button>
    </div>
  );
}

/* ---------- Add custom / edit wallet form ---------- */
function WalletFormModal({
  title, initial, onClose, onSave,
}: {
  title: string;
  initial?: Wallet;
  onClose: () => void;
  onSave: (patch: Partial<Wallet> & Pick<Wallet, "name" | "type" | "color" | "icon" | "initialBalance" | "linked">) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [type, setType] = useState<WalletType>(initial?.type ?? "cash");
  const [color, setColor] = useState(initial?.color ?? COLOR_CHOICES[6]);
  const [icon, setIcon] = useState(initial?.icon ?? "banknote");
  const [bal, setBal] = useState(initial ? String(initial.initialBalance) : "");
  const [masked, setMasked] = useState(initial?.maskedNumber ?? "");
  const [error, setError] = useState("");

  const iconKeys = Object.keys(WALLET_ICONS);
  const inputCls = "w-full rounded-xl border border-pine-900/15 bg-white px-3 py-2.5 text-sm outline-none focus:border-pine-700 focus:ring-2 focus:ring-pine-700/20";

  return (
    <Modal open onClose={onClose} title={title}>
      <div className="space-y-3">
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Palengke Wallet, Wife's GCash…" className={cx(inputCls, "mt-1")} autoFocus />
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Type</label>
          <div className="grid grid-cols-3 gap-1.5 mt-1">
            {([["ewallet", "E-Wallet", Smartphone], ["cash", "Cash", Banknote], ["bank", "Bank", Landmark]] as const).map(([val, label, Icon]) => (
              <button key={val} onClick={() => setType(val)} className={cx("flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-[11px] font-bold transition-all", type === val ? "border-pine-700 bg-pine-900 text-accent-bright" : "border-pine-900/15 text-pine-900")}>
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Opening balance (₱)</label>
            <input inputMode="decimal" value={bal} onChange={(e) => setBal(e.target.value)} placeholder="0.00" className={cx(inputCls, "mt-1 tabular-nums")} />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Account no. (opt.)</label>
            <input value={masked} onChange={(e) => setMasked(e.target.value)} placeholder="•••• 1234" className={cx(inputCls, "mt-1")} />
          </div>
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Color</label>
          <div className="flex flex-wrap gap-2 mt-1.5">
            {COLOR_CHOICES.map((c) => (
              <button key={c} onClick={() => setColor(c)} aria-label={`Color ${c}`} className={cx("w-8 h-8 rounded-full flex items-center justify-center transition-transform", color === c ? "ring-2 ring-offset-2 ring-pine-900 scale-110" : "")} style={{ backgroundColor: c }}>
                {color === c && <Check size={14} className="text-white" strokeWidth={3.5} />}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Icon</label>
          <div className="flex flex-wrap gap-2 mt-1.5">
            {iconKeys.map((k) => {
              const Icon = WALLET_ICONS[k];
              return (
                <button key={k} onClick={() => setIcon(k)} aria-label={k} className={cx("w-9 h-9 rounded-xl flex items-center justify-center border transition-all", icon === k ? "border-pine-700 bg-pine-900 text-accent-bright" : "border-pine-900/15 text-pine-800")}>
                  <Icon size={17} />
                </button>
              );
            })}
          </div>
        </div>
        {error && <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{error}</p>}
        <button
          onClick={() => {
            const amount = parseFloat(bal.replace(/,/g, "")) || 0;
            if (!name.trim()) { setError("Give this wallet a name."); return; }
            onSave({
              name: name.trim(), type, color, icon,
              initialBalance: Math.round(amount * 100) / 100,
              linked: initial?.linked ?? false,
              maskedNumber: masked.trim() || undefined,
              lastSync: initial?.lastSync ?? null,
            });
          }}
          className="w-full rounded-2xl bg-pine-900 text-accent-bright font-bold text-sm py-3.5 hover:bg-pine-800 transition-colors"
        >
          {initial ? "Save changes" : "Add wallet"}
        </button>
      </div>
    </Modal>
  );
}

/* ---------- Link e-wallet flow (simulated secure handshake) ---------- */
function LinkWalletModal({
  open, onClose, onAdd, onToast,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (w: Omit<Wallet, "id" | "createdAt">) => void;
  onToast: (msg: string) => void;
}) {
  const [provider, setProvider] = useState(PROVIDERS[0]);
  const [number, setNumber] = useState("");
  const [balance, setBalance] = useState("");
  const [stage, setStage] = useState<"idle" | "linking">("idle");
  const [step, setStep] = useState(0);
  const timer = useRef<number | null>(null);

  const steps = ["Contacting secure gateway…", "Verifying read-only access…", "Importing balance…"];

  useEffect(() => {
    if (!open) {
      setStage("idle"); setStep(0); setNumber(""); setBalance(""); setProvider(PROVIDERS[0]);
      if (timer.current) window.clearInterval(timer.current);
    }
  }, [open]);

  const start = () => {
    const digits = number.replace(/\D/g, "");
    if (digits.length < 7) return;
    setStage("linking");
    setStep(0);
    let i = 0;
    timer.current = window.setInterval(() => {
      i += 1;
      if (i < steps.length) {
        setStep(i);
      } else {
        if (timer.current) window.clearInterval(timer.current);
        const masked = digits.length >= 4 ? `•••• ${digits.slice(-4)}` : undefined;
        onAdd({
          name: provider.name,
          type: provider.type,
          color: provider.color,
          icon: provider.icon,
          initialBalance: parseFloat(balance.replace(/,/g, "")) || 0,
          maskedNumber: masked,
          linked: true,
          lastSync: new Date().toISOString(),
        });
        onToast(`${provider.name} linked successfully`);
        onClose();
      }
    }, 750);
  };

  return (
    <Modal open={open} onClose={onClose} title="Link an E-Wallet or Bank">
      {stage === "idle" ? (
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-2xl bg-sky-50 border border-sky-200 px-3 py-2.5 text-[10.5px] text-sky-900 leading-snug">
            <ShieldCheck size={15} className="shrink-0 mt-0.5 text-sky-600" />
            <span>iBadyet requests <b>read-only</b> access. We never see or store your MPIN/password, and funds can never move without your approval.</span>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Provider</label>
            <div className="relative mt-1">
              <select value={provider.name} onChange={(e) => setProvider(PROVIDERS.find((p) => p.name === e.target.value) ?? PROVIDERS[0])} className="w-full appearance-none rounded-xl border border-pine-900/15 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:border-pine-700">
                {PROVIDERS.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
            </div>
            <p className="text-[10px] text-ink-muted mt-1 flex items-center gap-1"><Building2 size={11} /> {provider.hint}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">{provider.type === "bank" ? "Account number" : "Mobile number"}</label>
              <input value={number} onChange={(e) => setNumber(e.target.value)} inputMode="numeric" placeholder={provider.type === "bank" ? "0123456789" : "09XX XXX XXXX"} className="w-full mt-1 rounded-xl border border-pine-900/15 bg-white px-3 py-2.5 text-sm tabular-nums outline-none focus:border-pine-700 focus:ring-2 focus:ring-pine-700/20" />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Current balance (₱)</label>
              <input value={balance} onChange={(e) => setBalance(e.target.value)} inputMode="decimal" placeholder="0.00" className="w-full mt-1 rounded-xl border border-pine-900/15 bg-white px-3 py-2.5 text-sm tabular-nums outline-none focus:border-pine-700 focus:ring-2 focus:ring-pine-700/20" />
            </div>
          </div>

          <button
            onClick={start}
            disabled={number.replace(/\D/g, "").length < 7}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-pine-900 text-accent-bright font-bold text-sm py-3.5 hover:bg-pine-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            <Link2 size={16} strokeWidth={2.5} /> Connect securely
          </button>
        </div>
      ) : (
        <div className="py-6 flex flex-col items-center text-center">
          <span className="relative flex items-center justify-center w-20 h-20">
            <span className="absolute inset-0 rounded-full border-4 border-pine-900/10" />
            <span className="absolute inset-0 rounded-full border-4 border-transparent border-t-pine-800 animate-spin" />
            <Loader2 size={26} className="text-pine-800 animate-pulse" />
          </span>
          <p className="mt-4 text-sm font-bold text-pine-950">{steps[step]}</p>
          <p className="mt-1 text-[10.5px] text-ink-muted">Establishing encrypted, read-only link with {provider.name}…</p>
          <div className="mt-4 flex gap-1.5">
            {steps.map((_, i) => (
              <span key={i} className={cx("h-1.5 rounded-full transition-all", i <= step ? "w-6 bg-pine-800" : "w-3 bg-pine-900/15")} />
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
