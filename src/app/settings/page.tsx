"use client";

import { useState } from "react";
import {
  Download, RotateCcw, Trash2, ShieldCheck, Smartphone, LogOut,
  BadgeCheck, ChevronRight, FlaskConical, Cloud, CloudOff, Loader2, UserRound,
} from "lucide-react";
import { useStore } from "@/lib/store";
import Link from "next/link";
import { downloadCSV, transactionsToCSV } from "@/lib/utils";
import { Card, Modal, SectionHeader } from "@/components/ui";
import { ImportCard } from "@/components/import-tools";

export default function SettingsPage() {
  const { state, resetDemoData, clearAllData, toast, user, syncStatus, signOut, deleteAccount } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);

  const exportCSV = () => {
    downloadCSV(`ibadyet-backup-${new Date().toISOString().slice(0, 10)}.csv`, transactionsToCSV(state.transactions, state));
    toast("Backup CSV downloaded");
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="text-[22px] lg:text-2xl font-black text-ink tracking-tight">Settings</h1>
        <p className="text-[11.5px] text-ink-muted mt-0.5">Data, sync and app preferences — all stored on this device.</p>
      </div>

      {/* Account */}
      <Card className="p-4 sm:p-5">
        <SectionHeader title="Account" />
        <div className="flex items-center gap-4">
          <span className="w-14 h-14 rounded-2xl bg-pine-950 text-accent-bright flex items-center justify-center text-lg font-black shrink-0 select-none">
            {user?.name ? user.name.trim().charAt(0).toUpperCase() : <UserRound size={22} />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black text-ink truncate">{user?.name ?? "Signed-in user"}</p>
            <p className="text-[10.5px] text-ink-muted truncate">{user?.email}</p>
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider rounded-full px-2 py-0.5 border">
              {syncStatus === "synced" && <span className="inline-flex items-center gap-1 text-accent border-accent/30 bg-accent/10 rounded-full px-2 py-0.5"><Cloud size={10} /> Synced to Neon</span>}
              {syncStatus === "syncing" && <span className="inline-flex items-center gap-1 text-ink-muted border-white/10 bg-white/5 rounded-full px-2 py-0.5"><Loader2 size={10} className="animate-spin" /> Saving…</span>}
              {syncStatus === "offline" && <span className="inline-flex items-center gap-1 text-[#E2A64B] border-[#E2A64B]/30 bg-[#E2A64B]/10 rounded-full px-2 py-0.5"><CloudOff size={10} /> Offline — kept on device, retries automatically</span>}
              {syncStatus === "local" && <span className="inline-flex items-center gap-1 text-ink-muted border-white/10 bg-white/5 rounded-full px-2 py-0.5"><CloudOff size={10} /> On-device only</span>}
              {syncStatus === "loading" && <span className="inline-flex items-center gap-1 text-ink-muted border-white/10 bg-white/5 rounded-full px-2 py-0.5"><Loader2 size={10} className="animate-spin" /> Checking sync…</span>}
            </p>
          </div>
          <button
            onClick={signOut}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2.5 text-[11px] font-bold text-ink hover:border-white/40 transition-colors shrink-0"
          >
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </Card>

      {/* Linked accounts overview */}
      <Card className="p-4 sm:p-5">
        <SectionHeader title="Connected accounts" action={<Link href="/wallets" className="text-ink-muted hover:text-ink flex items-center gap-0.5 text-[10.5px]">Manage <ChevronRight size={12} /></Link>} />
        {state.wallets.length === 0 ? (
          <p className="text-xs text-ink-muted">Nothing connected yet.</p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {state.wallets.map((w) => (
              <li key={w.id} className="flex items-center gap-2.5 py-2.5">
                <span className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0" style={{ backgroundColor: w.color }}>
                  {w.type === "cash" ? <span className="text-xs">💵</span> : w.type === "bank" ? <span className="text-xs">🏦</span> : <Smartphone size={13} />}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[11.5px] font-bold text-ink truncate">{w.name}</span>
                  <span className="block text-[9px] text-ink-muted">{w.linked ? "Read-only link · auto-sync" : "Manual entry"}</span>
                </span>
                {w.linked && <BadgeCheck size={15} className="text-accent-bright shrink-0" />}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 flex items-start gap-1.5 text-[9.5px] text-ink-muted leading-snug bg-accent/[0.12] border border-accent/25 rounded-xl px-3 py-2">
          <ShieldCheck size={12} className="shrink-0 mt-0.5 text-accent-bright" />
          iBadyet never asks for your MPIN or password. Live GCash/Maya/bank feeds in production require BSP-licensed aggregator APIs (e.g. Brankas, Xendit, Finverse); this build demonstrates the full flow with a local ledger.
        </p>
      </Card>

      {/* Data management */}
      {/* Import real statements / SMS receipts */}
      <Card className="p-4 sm:p-5">
        <SectionHeader title="Bring in real data" />
        <ImportCard />
      </Card>

      <Card className="p-4 sm:p-5">
        <SectionHeader title="Your data" />
        <div className="space-y-2">
          <button onClick={exportCSV} className="w-full flex items-center gap-3 rounded-2xl border border-white/10 px-4 py-3 hover:border-white/25 hover:bg-white/[0.03] transition-all text-left">
            <Download size={17} className="text-ink shrink-0" />
            <span className="flex-1">
              <span className="block text-[12px] font-bold text-ink">Export all transactions (CSV)</span>
              <span className="block text-[9.5px] text-ink-muted">Opens in Excel, Google Sheets, or any bank reconciliation tool</span>
            </span>
            <ChevronRight size={15} className="text-ink-muted" />
          </button>
          <button onClick={() => setConfirmReset(true)} className="w-full flex items-center gap-3 rounded-2xl border border-white/10 px-4 py-3 hover:border-[#E2A64B]/40 hover:bg-amber-400/10 transition-all text-left">
            <RotateCcw size={17} className="text-amber-400 shrink-0" />
            <span className="flex-1">
              <span className="block text-[12px] font-bold text-ink">Reload demo data</span>
              <span className="block text-[9.5px] text-ink-muted">Restore the sample wallets, transactions, budgets and goals</span>
            </span>
            <ChevronRight size={15} className="text-ink-muted" />
          </button>
          <button onClick={() => setConfirmClear(true)} className="w-full flex items-center gap-3 rounded-2xl border border-danger/25 px-4 py-3 hover:border-danger/40 hover:bg-danger/10 transition-all text-left">
            <Trash2 size={17} className="text-danger shrink-0" />
            <span className="flex-1">
              <span className="block text-[12px] font-bold text-danger">Erase everything</span>
              <span className="block text-[9.5px] text-danger">Delete all wallets, transactions, budgets, goals and bills — your account remains</span>
            </span>
            <ChevronRight size={15} className="text-danger" />
          </button>
          <button onClick={() => setConfirmDeleteAccount(true)} className="w-full flex items-center gap-3 rounded-2xl border border-[#E0634F]/25 px-4 py-3 hover:border-[#E0634F]/60 hover:bg-[#E0634F]/5 transition-all text-left">
            <UserRound size={17} className="text-[#E0634F] shrink-0" />
            <span className="flex-1">
              <span className="block text-[12px] font-bold text-[#E0634F]">Delete my account</span>
              <span className="block text-[9.5px] text-[#E0634F]/70">Permanently remove your account and every byte of its data from Neon</span>
            </span>
            <ChevronRight size={15} className="text-[#E0634F]/50" />
          </button>
        </div>
      </Card>

      {/* About */}
      <Card className="p-4 sm:p-5">
        <SectionHeader title="About iBadyet" />
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.png" alt="iBadyet icon" width={72} height={72} className="rounded-2xl shadow-md" />
          <div>
            <p className="text-base font-black text-ink">iBadyet <span className="text-[10px] align-middle font-bold text-ink-muted">v1.0.0</span></p>
            <p className="text-[10.5px] text-ink-muted leading-snug mt-0.5">Ang budgeting app para sa totoong buhay — e-wallets, cash on hand, budgets, bills at ipon, lahat isang lugar.</p>
            <p className="mt-1.5 text-[9px] uppercase tracking-[0.18em] font-bold text-ink-muted flex items-center gap-1"><Cloud size={10} /> Neon Postgres · synced across devices</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 mt-4 text-center">
          {[
            { n: state.wallets.length, l: "Wallets" },
            { n: state.transactions.length, l: "Txns" },
            { n: state.goals.length, l: "Goals" },
          ].map(({ n, l }) => (
            <div key={l} className="rounded-2xl bg-white/[0.04] py-2.5">
              <p className="text-lg font-black tabular-nums text-ink">{n}</p>
              <p className="text-[8.5px] uppercase tracking-wider font-bold text-ink-muted">{l}</p>
            </div>
          ))}
        </div>
      </Card>

      <p className="text-center text-[9.5px] text-ink-muted flex items-center justify-center gap-1.5"><FlaskConical size={11} /> iBadyet v2 · Neon-backed per-user ledgers · local cache for offline reads</p>

      {/* Confirm reset */}
      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Reload demo data">
        <p className="text-sm text-ink">This replaces everything currently saved with the original sample data. Your current changes will be lost.</p>
        <div className="flex gap-2 mt-4">
          <button onClick={() => setConfirmReset(false)} className="flex-1 rounded-2xl border border-white/20 py-3 text-xs font-bold text-ink">Keep mine</button>
          <button onClick={() => { resetDemoData(); toast("Demo data restored"); setConfirmReset(false); }} className="flex-1 rounded-2xl bg-amber-400 text-ink py-3 text-xs font-black hover:bg-amber-400">Reload demo</button>
        </div>
      </Modal>

      {/* Confirm delete account */}
      <Modal open={confirmDeleteAccount} onClose={() => setConfirmDeleteAccount(false)} title="Delete account">
        <p className="text-sm text-ink">This permanently deletes <b>{user?.email}</b> and all of its budgets, transactions, wallets, goals and bills from the database. It cannot be undone.</p>
        <div className="flex gap-2 mt-4">
          <button onClick={() => setConfirmDeleteAccount(false)} className="flex-1 rounded-2xl border border-white/20 py-3 text-xs font-bold text-ink">Keep my account</button>
          <button onClick={() => { deleteAccount(); }} className="flex-1 rounded-2xl bg-[#E0634F] text-white py-3 text-xs font-bold hover:bg-[#C8503F]">Delete forever</button>
        </div>
      </Modal>

      {/* Confirm clear */}
      <Modal open={confirmClear} onClose={() => setConfirmClear(false)} title="Erase everything">
        <p className="text-sm text-ink"><b>This wipes all your data</b> — wallets, transactions, budgets, goals and bills — in the cloud and on this device. There is no undo. Consider exporting a backup first. Your account and sign-in stay intact.</p>
        <div className="flex gap-2 mt-4">
          <button onClick={() => setConfirmClear(false)} className="flex-1 rounded-2xl border border-white/20 py-3 text-xs font-bold text-ink">Cancel</button>
          <button onClick={() => { clearAllData(); toast("All data erased"); setConfirmClear(false); }} className="flex-1 rounded-2xl bg-danger text-white py-3 text-xs font-bold hover:bg-[#C8503F]">Erase all</button>
        </div>
      </Modal>
    </div>
  );
}
