"use client";

import { useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
  CartesianGrid, AreaChart, Area, Legend,
} from "recharts";
import { Download, BarChart3, PiggyBank, Scale, TrendingUp } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, fmtPHP0, monthKey, last6Months, spendingByCategory, downloadCSV, transactionsToCSV, monthIncomeExpense, dailySpendThisMonth } from "@/lib/utils";
import { categoryById } from "@/lib/categories";
import { Card, SectionHeader, EmptyState } from "@/components/ui";

const DONUT_COLORS = ["#f97316", "#22c55e", "#3b82f6", "#ec4899", "#eab308", "#8b5cf6", "#06b6d4", "#ef4444", "#14b8a6", "#64748b"];

export default function ReportsPage() {
  const { state, toast } = useStore();
  const mk = monthKey();
  const points = useMemo(() => last6Months(state), [state]);
  const thisMonth = monthIncomeExpense(state, mk);
  const savingsRate = thisMonth.income > 0 ? ((thisMonth.income - thisMonth.expense) / thisMonth.income) * 100 : 0;
  const sixMonth = points.reduce((a, p) => ({ income: a.income + p.income, expense: a.expense + p.expense }), { income: 0, expense: 0 });
  const trendRate = sixMonth.income > 0 ? ((sixMonth.income - sixMonth.expense) / sixMonth.income) * 100 : 0;

  const spend = spendingByCategory(state, mk).filter((s) => s.categoryId !== "savings");
  const spendTotal = spend.reduce((s, x) => s + x.total, 0);
  const daily = useMemo(() => dailySpendThisMonth(state), [state]);
  const hasAnyData = state.transactions.length > 0;

  const donutData = spend.slice(0, 6).map((s) => ({ name: categoryById(s.categoryId).name, value: Math.round(s.total) }));

  const exportCSV = () => {
    downloadCSV(`ibadyet-report-${new Date().toISOString().slice(0, 10)}.csv`, transactionsToCSV(state.transactions, state));
    toast("Full ledger exported as CSV");
  };

  const tooltipStyle = {
    backgroundColor: "#0c2b23", border: "none", borderRadius: 12,
    fontSize: 11, color: "#d4f565", padding: "8px 12px",
  };

  if (!hasAnyData) {
    return (
      <div className="space-y-5">
        <h1 className="text-[22px] font-black text-pine-950 tracking-tight">Reports</h1>
        <EmptyState icon={<BarChart3 size={26} />} title="Nothing to chart yet" hint="Add a few transactions and your spending story will appear here." />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] lg:text-2xl font-black text-pine-950 tracking-tight">Reports &amp; Insights</h1>
          <p className="text-[11.5px] text-ink-muted mt-0.5">Six-month trend, category breakdown and daily burn rate.</p>
        </div>
        <button onClick={exportCSV} className="flex items-center gap-1.5 rounded-2xl border border-pine-900/20 bg-white px-3.5 py-2.5 text-[11.5px] font-bold text-pine-900 hover:border-pine-700 transition-colors">
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Headline stats */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { icon: TrendingUp, label: "Savings rate (6 mo)", value: `${trendRate.toFixed(0)}%`, tint: trendRate >= 0 ? "text-emerald-600 bg-emerald-50" : "text-rose-600 bg-rose-50" },
          { icon: Scale, label: "Net this month", value: `${thisMonth.net >= 0 ? "+" : "−"}${fmtPHP0(Math.abs(thisMonth.net))}`, tint: thisMonth.net >= 0 ? "text-emerald-600 bg-emerald-50" : "text-rose-600 bg-rose-50" },
          { icon: PiggyBank, label: "Saved this month", value: fmtPHP0(Math.max(0, thisMonth.income - thisMonth.expense)), tint: "text-teal-700 bg-teal-50" },
        ].map(({ icon: Icon, label, value, tint }) => (
          <Card key={label} className="p-3 sm:p-4">
            <span className={cx("inline-flex w-8 h-8 rounded-xl items-center justify-center", tint)}><Icon size={16} /></span>
            <p className="mt-2 text-[8px] sm:text-[9px] uppercase tracking-[0.14em] font-bold text-ink-muted leading-tight">{label}</p>
            <p className="text-sm sm:text-lg font-black tabular-nums text-pine-950 mt-0.5">{value}</p>
          </Card>
        ))}
      </div>

      {/* 6-month income vs expense */}
      <Card className="p-4 sm:p-5">
        <SectionHeader title="Income vs Expenses — last 6 months" />
        <div className="h-56 sm:h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={points} margin={{ top: 8, right: 4, left: -8, bottom: 0 }} barCategoryGap="28%">
              <CartesianGrid vertical={false} stroke="rgba(18,63,49,0.08)" strokeDasharray="4 4" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#627168", fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#627168" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
              <Tooltip cursor={{ fill: "rgba(18,63,49,0.06)" }} contentStyle={tooltipStyle} formatter={(value, name) => [fmtPHP0(Number(value)), name === "income" ? "Income" : "Expenses"] as [string, string]} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, fontWeight: 700 }} />
              <Bar dataKey="income" name="income" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={34} />
              <Bar dataKey="expense" name="expense" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={34} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid lg:grid-cols-5 gap-5">
        {/* Category donut */}
        <Card className="lg:col-span-2 p-4 sm:p-5">
          <SectionHeader title="Where money went — this month" />
          {donutData.length === 0 ? (
            <p className="text-xs text-ink-muted text-center py-10">No expenses recorded this month yet.</p>
          ) : (
            <>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={donutData} dataKey="value" innerRadius={48} outerRadius={74} paddingAngle={3} strokeWidth={2} stroke="#ffffff">
                      {donutData.map((entry, i) => (
                        <Cell key={entry.name} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} formatter={(value) => [fmtPHP0(Number(value)), "Spent"] as [string, string]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-1.5">
                {donutData.map((d, i) => (
                  <li key={d.name} className="flex items-center gap-2 text-[11px]">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: DONUT_COLORS[i % DONUT_COLORS.length] }} />
                    <span className="flex-1 truncate font-semibold text-pine-900">{d.name}</span>
                    <span className="tabular-nums font-bold text-pine-950">{fmtPHP0(d.value)}</span>
                    <span className="tabular-nums text-ink-muted w-9 text-right">{spendTotal > 0 ? Math.round((d.value / spendTotal) * 100) : 0}%</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        {/* Daily burn */}
        <Card className="lg:col-span-3 p-4 sm:p-5">
          <SectionHeader title="Daily spending pace — this month" />
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="burn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#123f31" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#123f31" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(18,63,49,0.08)" strokeDasharray="4 4" />
                <XAxis dataKey="day" tick={{ fontSize: 9, fill: "#627168" }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={18} />
                <YAxis tick={{ fontSize: 9, fill: "#627168" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                <Tooltip cursor={{ stroke: "#123f31", strokeDasharray: "4 2" }} contentStyle={tooltipStyle} formatter={(value) => [fmtPHP0(Number(value)), "Spent"] as [string, string]} labelFormatter={(l) => `Day ${l}`} />
                <Area type="monotone" dataKey="total" stroke="#123f31" strokeWidth={2.5} fill="url(#burn)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[10px] text-ink-muted mt-2 text-center">Savings rate this month: <b className={savingsRate >= 0 ? "text-emerald-700" : "text-rose-600"}>{savingsRate.toFixed(0)}%</b> of income kept</p>
        </Card>
      </div>
    </div>
  );
}
