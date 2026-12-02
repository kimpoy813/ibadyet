"use client";

import Link from "next/link";
import {
  Target, Receipt, BarChart3, Settings, ArrowLeftRight as TxnIcon,
  ChevronRight, Wallet, PieChart,
} from "lucide-react";

const LINKS = [
  { href: "/transactions", label: "Transactions", desc: "Full ledger — search, filter, export", icon: TxnIcon, tint: "bg-accent/[0.12] text-accent-bright" },
  { href: "/goals", label: "Savings Goals", desc: "Park money for big plans", icon: Target, tint: "bg-accent/[0.12] text-accent-bright" },
  { href: "/bills", label: "Bills & Dues", desc: "Recurring payments, never late", icon: Receipt, tint: "bg-accent/[0.12] text-accent-bright" },
  { href: "/reports", label: "Reports", desc: "Charts, trends and CSV export", icon: BarChart3, tint: "bg-accent/[0.12] text-accent-bright" },
  { href: "/wallets", label: "Wallets", desc: "E-wallets, banks and cash", icon: Wallet, tint: "bg-accent/[0.12] text-accent-bright" },
  { href: "/budgets", label: "Budgets", desc: "Monthly spending envelopes", icon: PieChart, tint: "bg-accent/[0.12] text-accent-bright" },
  { href: "/settings", label: "Settings", desc: "Data backup, reset and about", icon: Settings, tint: "bg-accent/[0.12] text-accent-bright" },
];

export default function MorePage() {
  return (
    <div className="space-y-4 max-w-lg">
      <div>
        <h1 className="text-[22px] font-black text-ink tracking-tight">More</h1>
        <p className="text-[11.5px] text-ink-muted mt-0.5">Everything else in iBadyet.</p>
      </div>
      <div className="grid gap-2">
        {LINKS.map(({ href, label, desc, icon: Icon, tint }) => (
          <Link key={href} href={href} className="flex items-center gap-3 rounded-2xl bg-pine-900 border border-white/[0.08] px-4 py-3.5 hover:border-white/25 hover:shadow-sm transition-all active:scale-[0.99]">
            <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${tint}`}>
              <Icon size={20} strokeWidth={2} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[13px] font-extrabold text-ink">{label}</span>
              <span className="block text-[10px] text-ink-muted">{desc}</span>
            </span>
            <ChevronRight size={17} className="text-ink-muted shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  );
}
