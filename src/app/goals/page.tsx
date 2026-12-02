"use client";

import { useState } from "react";
import { Plus, Target, Pencil, Trash2, HandCoins, CalendarClock, CheckCircle2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, fmtPHP0 } from "@/lib/utils";
import { Card, EmptyState, Modal, ProgressBar } from "@/components/ui";
import { differenceInCalendarMonths, parseISO } from "date-fns";

const EMOJIS = ["🛟", "💻", "🏝️", "🚗", "🏠", "🎓", "💍", "📱", "✈️", "🎁", "🛡️", "🎂"];
const COLORS = ["#0ea5e9", "#8b5cf6", "#f59e0b", "#10b981", "#ec4899", "#6366f1", "#14b8a6"];

export default function GoalsPage() {
  const { state, contributeGoal, addGoal, updateGoal, deleteGoal, toast } = useStore();
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [contributing, setContributing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] lg:text-2xl font-black text-pine-950 tracking-tight">Savings Goals</h1>
          <p className="text-[11.5px] text-ink-muted mt-0.5">Save with purpose — every peso parked here has a name and a date.</p>
        </div>
        <button onClick={() => setAddOpen(true)} className="flex items-center gap-1.5 rounded-2xl bg-pine-900 text-accent-bright px-4 py-2.5 text-[11.5px] font-black hover:bg-pine-800 transition-colors">
          <Plus size={14} strokeWidth={3} /> New Goal
        </button>
      </div>

      {/* Overview */}
      <Card className="p-4 sm:p-5 flex items-center gap-4 bg-gradient-to-br from-pine-900 to-pine-950 text-white border-pine-800">
        <span className="w-14 h-14 rounded-2xl bg-accent-bright/10 flex items-center justify-center shrink-0">
          <Target size={26} className="text-accent-bright" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[9px] uppercase tracking-[0.22em] text-accent-bright/90 font-bold">Total parked</p>
          <p className="text-2xl font-black tabular-nums leading-tight">{fmtPHP0(totalSaved)} <span className="text-xs text-white/50 font-bold">of {fmtPHP0(totalTarget)}</span></p>
          <ProgressBar pct={totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0} tone="lime" className="mt-2 bg-white/15" />
        </div>
      </Card>

      {state.goals.length === 0 ? (
        <EmptyState
          icon={<Target size={26} />}
          title="No goals yet"
          hint="Name your next big purchase — emergency fund, appliance, travel — and start dripping money into it."
          action={
            <button onClick={() => setAddOpen(true)} className="flex items-center gap-1.5 rounded-2xl bg-pine-900 text-accent-bright px-4 py-2.5 text-xs font-black">
              <Plus size={14} strokeWidth={3} /> Create a goal
            </button>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {state.goals.map((g) => {
            const pct = g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0;
            const done = g.saved >= g.target;
            const remaining = Math.max(0, g.target - g.saved);
            let pace: string | null = null;
            if (g.deadline && !done) {
              const monthsLeft = Math.max(1, differenceInCalendarMonths(parseISO(g.deadline), new Date()));
              pace = `₱${Math.ceil(remaining / monthsLeft).toLocaleString()}/mo to finish by ${new Date(g.deadline).toLocaleDateString("en-PH", { month: "short", year: "numeric" })}`;
            }
            return (
              <Card key={g.id} className="p-4 relative overflow-hidden">
                <div aria-hidden className="absolute -top-10 -right-10 w-28 h-28 rounded-full opacity-20" style={{ backgroundColor: g.color }} />
                <div className="relative">
                  <div className="flex items-start gap-3">
                    <span className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0" style={{ backgroundColor: `${g.color}22` }}>{g.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold text-pine-950 text-[13px] leading-tight">{g.name}</p>
                      {done ? (
                        <p className="text-[9.5px] font-black uppercase tracking-wider text-emerald-600 flex items-center gap-1 mt-1"><CheckCircle2 size={11} /> Fully funded!</p>
                      ) : pace ? (
                        <p className="text-[9.5px] font-semibold text-ink-muted flex items-center gap-1 mt-1"><CalendarClock size={10} /> {pace}</p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-end justify-between gap-2 mt-3">
                    <p className="text-xl font-black tabular-nums text-pine-950 leading-none">{fmtPHP0(g.saved)}<span className="block text-[9.5px] text-ink-muted font-bold mt-1">of {fmtPHP0(g.target)}</span></p>
                    <p className="text-sm font-black tabular-nums" style={{ color: g.color }}>{pct.toFixed(0)}%</p>
                  </div>
                  <ProgressBar pct={pct} tone="lime" className="mt-1.5" />
                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-pine-900/[0.06]">
                    <button
                      onClick={() => setContributing(g.id)}
                      className="flex items-center gap-1.5 rounded-xl bg-pine-900 text-accent-bright text-[10.5px] font-black px-3 py-2 hover:bg-pine-800 transition-colors"
                    >
                      <HandCoins size={13} /> Add money
                    </button>
                    <div className="flex items-center gap-1">
                      <button onClick={() => setEditing(g.id)} aria-label="Edit goal" className="p-2 rounded-lg text-pine-800 hover:bg-pine-900/5"><Pencil size={13} /></button>
                      <button onClick={() => setDeleting(g.id)} aria-label="Delete goal" className="p-2 rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 size={13} /></button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Contribute modal */}
      {contributing && (
        <ContributeModal
          goalId={contributing}
          onClose={() => setContributing(null)}
        />
      )}

      {/* Add / Edit modal */}
      {(addOpen || editing) && (
        <GoalFormModal
          goal={editing ? state.goals.find((g) => g.id === editing) ?? null : null}
          onClose={() => { setAddOpen(false); setEditing(null); }}
          onSubmit={(data) => {
            if (editing) { updateGoal(editing, data); toast("Goal updated"); }
            else { addGoal({ ...data, saved: 0 }); toast("Goal created"); }
            setAddOpen(false); setEditing(null);
          }}
        />
      )}

      {/* Delete confirm */}
      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete goal">
        <p className="text-sm text-pine-950">Delete this goal? Past contribution transactions stay in your ledger, unlinked.</p>
        <div className="flex gap-2 mt-4">
          <button onClick={() => setDeleting(null)} className="flex-1 rounded-2xl border border-pine-900/20 py-3 text-xs font-bold text-pine-900">Cancel</button>
          <button onClick={() => { if (deleting) { deleteGoal(deleting); toast("Goal deleted"); } setDeleting(null); }} className="flex-1 rounded-2xl bg-rose-600 text-white py-3 text-xs font-bold hover:bg-rose-700">Delete</button>
        </div>
      </Modal>
    </div>
  );
}

function ContributeModal({ goalId, onClose }: { goalId: string; onClose: () => void }) {
  const { state, contributeGoal, toast } = useStore();
  const goal = state.goals.find((g) => g.id === goalId);
  const [amount, setAmount] = useState("500");
  const [walletId, setWalletId] = useState(state.wallets[0]?.id ?? "");
  const [note, setNote] = useState("");

  if (!goal) return null;
  const remaining = Math.max(0, goal.target - goal.saved);

  return (
    <Modal open onClose={onClose} title={`Add to “${goal.name}”`}>
      <div className="space-y-3">
        <p className="text-xs text-ink-muted">{fmtPHP0(remaining)} remaining to reach your target.</p>
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Amount (₱)</label>
          <input autoFocus inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full mt-1 rounded-xl border border-pine-900/15 bg-white px-3 py-2.5 text-lg font-bold tabular-nums outline-none focus:border-pine-700" />
          <div className="flex gap-1.5 mt-2">
            {[100, 500, 1000, 3000].map((q) => (
              <button key={q} onClick={() => setAmount(String(q))} className="px-2.5 py-1 text-[11px] font-semibold rounded-full bg-pine-900/5 text-pine-800 hover:bg-pine-900/10">₱{q.toLocaleString()}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">From wallet</label>
          <select value={walletId} onChange={(e) => setWalletId(e.target.value)} className="w-full mt-1 rounded-xl border border-pine-900/15 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:border-pine-700">
            {state.wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Note (optional)</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. 13th month pay" className="w-full mt-1 rounded-xl border border-pine-900/15 bg-white px-3 py-2.5 text-sm outline-none focus:border-pine-700" />
        </div>
        <button
          onClick={() => {
            const val = parseFloat(amount.replace(/,/g, ""));
            if (!Number.isFinite(val) || val <= 0 || !walletId) return;
            contributeGoal(goalId, Math.round(val * 100) / 100, walletId, note.trim() || undefined);
            toast(`₱${val.toLocaleString()} moved to ${goal.name}`);
            onClose();
          }}
          className="w-full rounded-2xl bg-pine-900 text-accent-bright font-bold text-sm py-3.5 hover:bg-pine-800 transition-colors"
        >
          Confirm contribution
        </button>
      </div>
    </Modal>
  );
}

function GoalFormModal({
  goal, onClose, onSubmit,
}: {
  goal: import("@/lib/types").Goal | null;
  onClose: () => void;
  onSubmit: (data: { name: string; emoji: string; color: string; target: number; deadline: string | null }) => void;
}) {
  const [name, setName] = useState(goal?.name ?? "");
  const [emoji, setEmoji] = useState(goal?.emoji ?? EMOJIS[0]);
  const [color, setColor] = useState(goal?.color ?? COLORS[0]);
  const [target, setTarget] = useState(goal ? String(goal.target) : "");
  const [deadline, setDeadline] = useState(goal?.deadline ?? "");
  const [error, setError] = useState("");

  const inputCls = "w-full rounded-xl border border-pine-900/15 bg-white px-3 py-2.5 text-sm outline-none focus:border-pine-700";

  return (
    <Modal open onClose={onClose} title={goal ? "Edit Goal" : "New Savings Goal"}>
      <div className="space-y-3">
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Goal name</label>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Emergency Fund" className={cx(inputCls, "mt-1")} />
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Icon</label>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {EMOJIS.map((e) => (
              <button key={e} onClick={() => setEmoji(e)} className={cx("w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all", emoji === e ? "bg-pine-900 ring-2 ring-accent scale-110" : "bg-pine-900/5 hover:bg-pine-900/10")}>{e}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Color</label>
          <div className="flex flex-wrap gap-2 mt-1.5">
            {COLORS.map((c) => (
              <button key={c} onClick={() => setColor(c)} aria-label={c} className={cx("w-7 h-7 rounded-full transition-transform", color === c ? "ring-2 ring-offset-2 ring-pine-900 scale-110" : "")} style={{ backgroundColor: c }} />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Target (₱)</label>
            <input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="50,000" className={cx(inputCls, "mt-1 tabular-nums")} />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Deadline (opt.)</label>
            <input type="date" value={deadline ?? ""} onChange={(e) => setDeadline(e.target.value)} className={cx(inputCls, "mt-1")} />
          </div>
        </div>
        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
        <button
          onClick={() => {
            const val = parseFloat(target.replace(/,/g, ""));
            if (!name.trim() || !Number.isFinite(val) || val <= 0) { setError("Name the goal and set a target above zero."); return; }
            onSubmit({ name: name.trim(), emoji, color, target: Math.round(val * 100) / 100, deadline: deadline || null });
          }}
          className="w-full rounded-2xl bg-pine-900 text-accent-bright font-bold text-sm py-3.5 hover:bg-pine-800 transition-colors"
        >
          {goal ? "Save changes" : "Create goal"}
        </button>
      </div>
    </Modal>
  );
}
