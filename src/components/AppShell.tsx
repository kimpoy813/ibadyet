"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Home, Wallet, ArrowLeftRight, PieChart, Target, Receipt, BarChart3, Settings,
  Plus, LayoutGrid, CheckCircle2,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, fmtPHP0 } from "@/lib/utils";
import { Modal } from "./ui";
import TransactionForm from "./TransactionForm";

const NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/wallets", label: "Wallets", icon: Wallet },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/budgets", label: "Budgets", icon: PieChart },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/bills", label: "Bills", icon: Receipt },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

const MOBILE_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/wallets", label: "Wallets", icon: Wallet },
  { href: "/budgets", label: "Budgets", icon: PieChart },
  { href: "/more", label: "More", icon: LayoutGrid },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { mounted, totalBalance, openQuickAdd, quickAdd, closeQuickAdd, toasts } = useStore();

  // The login screen is standalone — never gate it on the session hydrate.
  if (pathname === "/login") return <>{children}</>;

  if (!mounted) {
    return (
      <div className="min-h-dvh bg-pine-950 flex flex-col items-center justify-center gap-4">
        <div className="w-16 h-16 rounded-3xl bg-pine-800 flex items-center justify-center animate-pulse">
          <Image src="/icon.png" alt="iBadyet" width={56} height={56} className="rounded-2xl" priority />
        </div>
        <p className="text-accent-bright text-xs font-bold uppercase tracking-[0.35em]">iBadyet</p>
      </div>
    );
  }

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="min-h-dvh bg-cream text-ink">
      {/* ===== Desktop sidebar ===== */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-pine-950 text-white z-40">
        <Link href="/" className="flex items-center gap-3 px-6 pt-7 pb-6">
          <Image src="/icon.png" alt="iBadyet logo" width={44} height={44} className="rounded-2xl shadow-lg shadow-black/30" priority />
          <span>
            <span className="block text-xl font-black tracking-tight text-accent-bright leading-none">iBadyet</span>
            <span className="block text-[10px] uppercase tracking-[0.22em] text-white/45 mt-1.5">Pera Monitor</span>
          </span>
        </Link>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cx(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] font-semibold transition-all",
                isActive(href)
                  ? "bg-accent text-white shadow-[0_4px_18px_-6px_rgba(15,118,110,0.6)]"
                  : "text-white/65 hover:text-white hover:bg-white/[0.06]"
              )}
            >
              <Icon size={18} strokeWidth={2.1} />
              {label}
            </Link>
          ))}
        </nav>

        <div className="px-4 pb-6">
          <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-4">
            <p className="text-[9.5px] uppercase tracking-[0.2em] text-white/45 font-bold">Total Balance</p>
            <p className="text-2xl font-black tabular-nums text-accent-bright mt-1 leading-none">{fmtPHP0(totalBalance)}</p>
            <button
              onClick={() => openQuickAdd("expense")}
              className="mt-3 w-full flex items-center justify-center gap-1.5 rounded-xl bg-accent text-white text-xs font-black py-2.5 hover:brightness-110 transition-colors"
            >
              <Plus size={15} strokeWidth={3} /> Add Transaction
            </button>
          </div>
        </div>
      </aside>

      {/* ===== Mobile top bar ===== */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-pine-950 text-white">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/icon.png" alt="iBadyet" width={30} height={30} className="rounded-lg" />
          <span className="text-base font-black text-accent-bright tracking-tight">iBadyet</span>
        </Link>
        <Link href="/wallets" className="flex flex-col items-end">
          <span className="text-[8.5px] uppercase tracking-[0.18em] text-white/50 font-bold leading-none">Net Worth</span>
          <span className="text-[13px] font-extrabold tabular-nums text-white leading-tight">{fmtPHP0(totalBalance)}</span>
        </Link>
      </header>

      {/* ===== Main content ===== */}
      <main className="lg:pl-64 pb-28 lg:pb-10">
        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 pt-4 lg:pt-7">
          {children}
        </div>
      </main>

      {/* ===== Mobile bottom nav ===== */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-pine-950/95 backdrop-blur border-t border-white/10 px-2 pb-[max(env(safe-area-inset-bottom),0.4rem)] pt-1.5"
        aria-label="Primary navigation"
      >
        <div className="grid grid-cols-5 items-end">
          {MOBILE_NAV.slice(0, 2).map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cx(
                "flex flex-col items-center gap-0.5 py-1.5 rounded-xl transition-colors",
                isActive(href) ? "text-accent-bright" : "text-white/55"
              )}
            >
              <Icon size={20} strokeWidth={isActive(href) ? 2.4 : 1.8} />
              <span className="text-[9px] font-bold">{label}</span>
            </Link>
          ))}
          <div className="flex justify-center">
            <button
              onClick={() => openQuickAdd("expense")}
              aria-label="Add transaction"
              className="-mt-7 w-14 h-14 rounded-2xl bg-accent text-white flex items-center justify-center shadow-[0_6px_22px_-6px_rgba(15,118,110,0.5)] border-4 border-pine-950 active:scale-95 transition-transform"
            >
              <Plus size={26} strokeWidth={3} />
            </button>
          </div>
          {MOBILE_NAV.slice(2).map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cx(
                "flex flex-col items-center gap-0.5 py-1.5 rounded-xl transition-colors",
                isActive(href) ? "text-accent-bright" : "text-white/55"
              )}
            >
              <Icon size={20} strokeWidth={isActive(href) ? 2.4 : 1.8} />
              <span className="text-[9px] font-bold">{label}</span>
            </Link>
          ))}
        </div>
      </nav>

      {/* ===== Global quick-add / edit modal ===== */}
      <Modal
        open={quickAdd.open}
        onClose={closeQuickAdd}
        title={quickAdd.edit ? "Edit Transaction" : "Add Transaction"}
        wide
      >
        <TransactionForm key={quickAdd.edit?.id ?? quickAdd.type} />
      </Modal>

      {/* ===== Toasts ===== */}
      <div className="fixed z-50 bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 w-full max-w-sm px-4 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-2 bg-pine-950 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-xl border border-white/10 animate-[slideUp_.2s_ease]"
          >
            <CheckCircle2 size={16} className="text-accent-bright" /> {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
