"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  Mail, Lock, User, ArrowRight, Loader2, ShieldCheck, Wallet, PieChart, Cloud,
} from "lucide-react";
import { cx } from "@/lib/utils";

function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/";

  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const inputCls =
    "w-full rounded-xl border border-white/10 bg-pine-900 pl-10 pr-3 py-3 text-sm outline-none placeholder:text-ink-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/20 transition";

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch(tab === "signin" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tab === "signin" ? { email, password } : { email, password, displayName: name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong. Try again.");
        return;
      }
      // Full navigation: the account store hydrates on mount, so reload into the app.
      window.location.assign(next);
    } catch {
      setError("Network error — check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh bg-cream grid lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden lg:flex flex-col justify-between bg-pine-950 text-white p-12 overflow-hidden">
        <div aria-hidden className="absolute inset-0 opacity-[0.35]" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)", backgroundSize: "26px 26px" }} />
        <div className="relative flex items-center gap-3">
          <Image src="/icon.png" alt="iBadyet" width={44} height={44} className="rounded-2xl" priority />
          <span>
            <span className="block text-xl font-black tracking-tight text-accent-bright leading-none">iBadyet</span>
            <span className="block text-[9px] uppercase tracking-[0.28em] text-white/40 mt-1.5">Pera Monitor</span>
          </span>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-black leading-[1.15] tracking-tight">
            Every peso.<br />
            One ledger.<br />
            <span className="text-accent-bright">Zero guesswork.</span>
          </h1>
          <p className="mt-5 text-sm text-white/60 leading-relaxed">
            Link your e-wallets and bank accounts, track cash on hand, budget every month and reach your savings goals — privately, in one place.
          </p>
          <ul className="mt-8 space-y-4">
            {[
              { icon: Wallet, text: "GCash, Maya, banks and pocket cash — one balance" },
              { icon: PieChart, text: "Monthly envelope budgets with over-spend alerts" },
              { icon: Cloud, text: "Your own private account, synced across devices" },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-[13px] text-white/75">
                <span className="w-8 h-8 rounded-lg bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
                  <Icon size={15} className="text-accent-bright" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-[10px] uppercase tracking-[0.22em] text-white/30 font-bold flex items-center gap-2">
          <ShieldCheck size={12} className="text-accent-bright" /> Read-only wallet links · bank-grade encryption
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2.5 mb-8 justify-center">
            <Image src="/icon.png" alt="iBadyet" width={38} height={38} className="rounded-xl" priority />
            <span className="text-2xl font-black text-ink tracking-tight">iBadyet</span>
          </div>

          <h2 className="text-2xl font-black text-ink tracking-tight">{tab === "signin" ? "Welcome back" : "Create your account"}</h2>
          <p className="text-xs text-ink-muted mt-1">
            {tab === "signin" ? "Sign in to your private budget ledger." : "Free forever. Ready in under a minute."}
          </p>

          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/[0.05] mt-6" role="tablist">
            {(["signin", "signup"] as const).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => { setTab(t); setError(""); }}
                className={cx(
                  "py-2.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all",
                  tab === t ? "bg-pine-800 text-white shadow-sm" : "text-ink-muted hover:text-ink"
                )}
              >
                {t === "signin" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-3">
            {tab === "signup" && (
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" aria-label="Your name" className={inputCls} />
              </div>
            )}
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="you@example.com" autoComplete="email" aria-label="Email" className={inputCls} />
            </div>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submit()}
                type="password"
                placeholder={tab === "signin" ? "Your password" : "At least 8 characters"}
                autoComplete={tab === "signin" ? "current-password" : "new-password"}
                aria-label="Password"
                className={inputCls}
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-[#E0634F] bg-[#E0634F]/10 border border-[#E0634F]/20 rounded-xl px-3 py-2.5">{error}</p>
            )}

            <button
              onClick={submit}
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent text-white font-bold text-sm py-3.5 hover:bg-[#12836F] disabled:opacity-60 transition-all active:scale-[0.99] shadow-[0_8px_24px_-8px_rgba(15,118,110,0.55)]"
            >
              {busy ? <Loader2 size={17} className="animate-spin" /> : <>{tab === "signin" ? "Sign in" : "Create account"} <ArrowRight size={16} strokeWidth={2.5} /></>}
            </button>
          </div>

          <p className="mt-4 text-center text-[10px] text-ink-muted leading-relaxed">
            By continuing you agree to keep your own books honest.<br />Passwords are bcrypt-hashed; sessions are signed httpOnly cookies.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
