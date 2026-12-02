"use client";

import { useMemo, useState } from "react";
import { FileUp, MessageSquareText, Loader2, AlertTriangle, CheckCircle2, FileText } from "lucide-react";
import { useStore } from "@/lib/store";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";
import {
  parseSmsReceipt, parseCsvStatement, splitDuplicates, guessCategoryId,
  type ParsedRow,
} from "@/lib/import";
import { cx, fmtPHP, fmtPHP0 } from "@/lib/utils";
import { Modal } from "./ui";

const inputCls =
  "w-full rounded-xl border border-white/15 bg-pine-800 px-3 py-2 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 transition";
const selectCls =
  "rounded-lg border border-white/15 bg-pine-800 px-2 py-1 text-[10px] text-ink outline-none focus:border-accent";

/* ============================ SMS receipt ============================ */

export function SmsImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, addTransaction, toast } = useStore();
  const [raw, setRaw] = useState("");
  const [parsed, setParsed] = useState<ParsedRow | null>(null);
  const [walletId, setWalletId] = useState(state.wallets[0]?.id ?? "");
  const [error, setError] = useState("");

  const wallets = state.wallets;

  const parse = () => {
    setError("");
    const guess = parseSmsReceipt(raw);
    if (!guess) {
      setParsed(null);
      setError("Couldn't read an amount or date from that text — paste the full SMS receipt.");
      return;
    }
    setParsed(guess);
  };

  const commit = () => {
    if (!parsed || !walletId) return;
    addTransaction({
      type: parsed.type,
      amount: Math.round(parsed.amount * 100) / 100,
      categoryId: parsed.categoryId,
      walletId,
      date: parsed.date,
      merchant: parsed.merchant.slice(0, 80),
      note: "Imported from SMS receipt",
    });
    toast("Transaction added from SMS");
    setRaw(""); setParsed(null); setError("");
    onClose();
  };

  const cats = parsed?.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <Modal open={open} onClose={onClose} title="Paste SMS receipt">
      <p className="text-[11px] text-ink-muted leading-snug">
        GCash and Maya text a receipt for every transaction. Paste one here and we&apos;ll pre-fill it — you review before it lands in your ledger.
      </p>

      <textarea
        value={raw}
        onChange={(e) => { setRaw(e.target.value); setParsed(null); }}
        rows={3}
        autoFocus
        placeholder="e.g. GCash: Paid PHP 250.00 to PUREGOLD SUCATAL 0927 26-11-2026 Ref 1234567890"
        className={cx(inputCls, "mt-3 font-mono text-[11px] leading-relaxed")}
        aria-label="SMS receipt text"
      />
      <button
        onClick={parse}
        className="mt-2 w-full rounded-xl bg-accent text-white text-xs font-bold py-2.5 hover:bg-[#12836F] transition-colors"
      >
        Parse receipt
      </button>
      {error && <p role="alert" className="mt-2 text-[11px] font-semibold text-danger bg-danger/10 border border-danger/25 rounded-xl px-3 py-2">{error}</p>}

      {parsed && (
        <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 space-y-2.5 animate-[fadeIn_.2s_ease]">
          <p className="text-[9px] uppercase tracking-[0.18em] font-bold text-accent-bright">Detected — edit if wrong</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[10px] text-ink-muted">Type
              <select value={parsed.type} onChange={(e) => setParsed({ ...parsed, type: e.target.value as ParsedRow["type"], categoryId: guessCategoryId(parsed.merchant, e.target.value as ParsedRow["type"]) })} className={cx(selectCls, "mt-1 w-full py-2 text-[11px]")}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </label>
            <label className="text-[10px] text-ink-muted">Amount (₱)
              <input type="number" min="0" step="0.01" value={parsed.amount} onChange={(e) => setParsed({ ...parsed, amount: parseFloat(e.target.value) || 0 })} className={cx(inputCls, "mt-1 tabular-nums")} />
            </label>
            <label className="text-[10px] text-ink-muted">Date
              <input type="date" value={parsed.date} onChange={(e) => setParsed({ ...parsed, date: e.target.value })} className={cx(inputCls, "mt-1")} />
            </label>
            <label className="text-[10px] text-ink-muted">Wallet
              <select value={walletId} onChange={(e) => setWalletId(e.target.value)} className={cx(selectCls, "mt-1 w-full py-2 text-[11px]")}>
                {wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </label>
          </div>
          <label className="block text-[10px] text-ink-muted">Merchant / description
            <input value={parsed.merchant} onChange={(e) => setParsed({ ...parsed, merchant: e.target.value })} className={cx(inputCls, "mt-1")} />
          </label>
          <label className="block text-[10px] text-ink-muted">Category
            <select value={parsed.categoryId} onChange={(e) => setParsed({ ...parsed, categoryId: e.target.value })} className={cx(selectCls, "mt-1 w-full py-2 text-[11px]")}>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <button onClick={commit} disabled={!parsed.amount || parsed.amount <= 0} className="w-full rounded-xl bg-accent text-white text-xs font-bold py-3 hover:bg-[#12836F] transition-colors disabled:opacity-40">
            Add transaction · {fmtPHP(Math.abs(parsed.amount) || 0)}
          </button>
        </div>
      )}
    </Modal>
  );
}

/* ============================ CSV statement =========================== */

export function CsvImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, addTransactionsBulk, toast } = useStore();
  const [walletId, setWalletId] = useState(state.wallets[0]?.id ?? "");
  const [result, setResult] = useState<ReturnType<typeof parseCsvStatement> | null>(null);
  const [dupes, setDupes] = useState<ParsedRow[]>([]);
  const [edits, setEdits] = useState<ParsedRow[] | null>(null);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");

  const withType = (rows: ParsedRow[]): ParsedRow[] => rows;

  const onFile = (file: File | undefined) => {
    setError(""); setResult(null); setDupes([]); setEdits(null);
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { setError("File is over 8 MB — export a smaller date range."); return; }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const parsed = parseCsvStatement(text);
      if (parsed.rows.length === 0) {
        setError(`No transactions found (${parsed.skipped.length} rows skipped). ${parsed.mapping}.`);
        setResult(parsed);
        setEdits([]);
        return;
      }
      const { fresh, dupes: dup } = splitDuplicates(parsed.rows, state.transactions);
      setResult(parsed);
      setDupes(dup);
      setEdits(fresh);
    };
    reader.onerror = () => setError("Couldn't read that file.");
    reader.readAsText(file);
  };

  const commit = () => {
    if (!edits || edits.length === 0 || !walletId) return;
    addTransactionsBulk(edits.map((r) => ({
      type: r.type,
      amount: Math.round(r.amount * 100) / 100,
      categoryId: r.categoryId,
      walletId,
      date: r.date,
      merchant: r.merchant,
      note: `Imported from ${fileName || "statement CSV"}`,
    })));
    toast(`Imported ${edits.length} transaction${edits.length > 1 ? "s" : ""}${dupes.length ? ` · ${dupes.length} duplicate${dupes.length > 1 ? "s" : ""} skipped` : ""}`);
    setResult(null); setEdits(null); setDupes([]); setFileName(""); setError("");
    onClose();
  };

  const shown = useMemo(() => edits?.slice(0, 60) ?? [], [edits]);

  return (
    <Modal open={open} onClose={onClose} title="Import statement (CSV)" wide>
      <p className="text-[11px] text-ink-muted leading-snug">
        Works with the transaction-history exports from GCash, Maya, BDO, BPI, UnionBank and most PH banks. We auto-detect the date, description and amount columns — nothing leaves your device except what you already sync to your own Neon ledger.
      </p>

      <div className="mt-3 flex items-center gap-2">
        <label className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-white/[0.03] px-4 py-5 cursor-pointer hover:border-accent/50 hover:bg-accent/5 transition-colors text-center">
          <FileUp size={17} className="text-accent-bright shrink-0" />
          <span className="text-[11px] font-semibold text-ink leading-snug">
            {fileName || "Choose CSV file…"}<br />
            <span className="text-ink-muted font-normal">columns are auto-detected</span>
          </span>
          <input type="file" accept=".csv,text/csv,text/plain" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} aria-label="CSV statement file" />
        </label>
      </div>

      {error && <p role="alert" className="mt-2 text-[11px] font-semibold text-danger bg-danger/10 border border-danger/25 rounded-xl px-3 py-2 flex items-start gap-1.5"><AlertTriangle size={13} className="shrink-0 mt-0.5" />{error}</p>}

      {result && edits && (
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] font-bold">
            <span className="inline-flex items-center gap-1 rounded-full bg-accent/[0.12] text-accent-bright px-2 py-1"><CheckCircle2 size={10} />{edits.length} to import</span>
            {dupes.length > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/10 text-amber-300 px-2 py-1">{dupes.length} duplicates skipped</span>}
            {result.skipped.length > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-white/5 text-ink-muted px-2 py-1">{result.skipped.length} unreadable rows skipped</span>}
          </div>
          <p className="text-[9px] text-ink-muted">Parsing: {result.mapping}</p>

          {edits.length > 0 && (
            <>
              <div className="max-h-56 overflow-y-auto rounded-2xl border border-white/10 divide-y divide-white/[0.06]">
                {shown.map((r, i) => (
                  <div key={i} className="flex items-center gap-2 px-2.5 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[10.5px] font-semibold text-ink truncate">{r.merchant}</p>
                      <p className="text-[8.5px] text-ink-muted">{r.date} · {r.type === "income" ? "Income" : "Expense"}</p>
                    </div>
                    <select
                      value={r.categoryId}
                      onChange={(e) => setEdits(edits.map((x, j) => (j === i ? { ...x, categoryId: e.target.value } : x)))}
                      className={selectCls}
                      aria-label="Category"
                    >
                      {(r.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    <span className={cx("text-[10px] font-bold tabular-nums w-[68px] text-right shrink-0", r.type === "income" ? "text-accent-bright" : "text-ink")}>
                      {r.type === "income" ? "+" : "−"}{fmtPHP0(r.amount)}
                    </span>
                  </div>
                ))}
              </div>
              {edits.length > shown.length && (
                <p className="text-[9.5px] text-ink-muted text-center">Showing first {shown.length} of {edits.length} — all will be imported.</p>
              )}
              <div className="flex items-center gap-2">
                <label className="text-[10px] text-ink-muted shrink-0" htmlFor="csv-wallet">Import into</label>
                <select id="csv-wallet" value={walletId} onChange={(e) => setWalletId(e.target.value)} className={cx(selectCls, "flex-1 py-2 text-[11px]")}>
                  {state.wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <button onClick={commit} className="w-full rounded-xl bg-accent text-white text-xs font-bold py-3 hover:bg-[#12836F] transition-colors flex items-center justify-center gap-2">
                <FileText size={14} /> Import {edits.length} transaction{edits.length > 1 ? "s" : ""}
              </button>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ======================== Settings entry card ========================= */

export function ImportCard() {
  const [smsOpen, setSmsOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          onClick={() => setCsvOpen(true)}
          className="flex items-center gap-3 rounded-2xl border border-white/10 px-4 py-3.5 hover:border-accent/40 hover:bg-accent/5 transition-all text-left"
        >
          <span className="w-10 h-10 rounded-xl bg-accent/[0.12] text-accent-bright flex items-center justify-center shrink-0"><FileUp size={18} /></span>
          <span className="min-w-0">
            <span className="block text-[12px] font-bold text-ink">Import statement</span>
            <span className="block text-[9.5px] text-ink-muted leading-snug mt-0.5">CSV export from GCash, Maya, BDO, BPI… auto-categorized, de-duplicated</span>
          </span>
        </button>
        <button
          onClick={() => setSmsOpen(true)}
          className="flex items-center gap-3 rounded-2xl border border-white/10 px-4 py-3.5 hover:border-accent/40 hover:bg-accent/5 transition-all text-left"
        >
          <span className="w-10 h-10 rounded-xl bg-accent/[0.12] text-accent-bright flex items-center justify-center shrink-0"><MessageSquareText size={18} /></span>
          <span className="min-w-0">
            <span className="block text-[12px] font-bold text-ink">Paste SMS receipt</span>
            <span className="block text-[9.5px] text-ink-muted leading-snug mt-0.5">e.g. “Paid PHP 250.00 to PUREGOLD…” → reviewed &amp; added in seconds</span>
          </span>
        </button>
      </div>
      <p className="text-[9px] text-ink-muted leading-snug mt-2 px-1">
        True live feeds (auto-sync of balances &amp; transactions) require a BSP-licensed Open Finance aggregator — Brankas or Finverse — with a business agreement and API keys. iBadyet can be wired to one when you have those; your data never goes anywhere except your own Neon database.
      </p>
      <SmsImportModal open={smsOpen} onClose={() => setSmsOpen(false)} />
      <CsvImportModal open={csvOpen} onClose={() => setCsvOpen(false)} />
    </>
  );
}
