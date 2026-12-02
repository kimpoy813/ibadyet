"use client";

import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
  type ReactNode,
} from "react";
import type { AppState, Bill, Goal, Transaction, TxType, Wallet } from "./types";
import { computeBalances, uid } from "./utils";
import { buildSeed, EMPTY_STATE } from "./seed";

const STORAGE_KEY = "ibadyet-state-v1";

export type QuickAddType = TxType;

interface QuickAddConfig {
  open: boolean;
  type: QuickAddType;
  edit: Transaction | null;
}

interface Toast {
  id: number;
  message: string;
}

export interface SessionInfo {
  id: string;
  email: string;
  name: string;
}

export type SyncStatus = "loading" | "synced" | "syncing" | "offline" | "local";

interface Store {
  state: AppState;
  mounted: boolean;
  user: SessionInfo | null;
  syncStatus: SyncStatus;
  signOut: () => void;
  deleteAccount: () => Promise<void>;
  balances: Record<string, number>;
  totalBalance: number;
  cashOnHand: number;

  // quick add / edit transaction modal (rendered once in AppShell)
  quickAdd: QuickAddConfig;
  openQuickAdd: (type?: QuickAddType, edit?: Transaction | null) => void;
  closeQuickAdd: () => void;

  toast: (message: string) => void;
  toasts: Toast[];

  // actions
  addTransaction: (tx: Omit<Transaction, "id" | "createdAt">) => void;
  addTransactionsBulk: (txs: Array<Omit<Transaction, "id" | "createdAt">>) => void;
  updateTransaction: (id: string, patch: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;

  addWallet: (w: Omit<Wallet, "id" | "createdAt">) => void;
  updateWallet: (id: string, patch: Partial<Wallet>) => void;
  deleteWallet: (id: string) => void;
  syncWallet: (id: string) => void;

  setBudget: (categoryId: string, limit: number) => void;
  deleteBudget: (id: string) => void;

  addGoal: (g: Omit<Goal, "id" | "createdAt" | "saved"> & { saved?: number }) => void;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  contributeGoal: (goalId: string, amount: number, walletId: string, note?: string) => void;

  addBill: (b: Omit<Bill, "id" | "createdAt">) => void;
  updateBill: (id: string, patch: Partial<Bill>) => void;
  deleteBill: (id: string) => void;
  payBill: (billId: string) => void;

  resetDemoData: () => void;
  clearAllData: () => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  // SSR-safe: start empty, hydrate from the server (or legacy local data)
  // only on the client inside useEffect — new Date() is not allowed during prerender.
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<SessionInfo | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("loading");
  const [quickAdd, setQuickAdd] = useState<QuickAddConfig>({ open: false, type: "expense", edit: null });
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    let cancelled = false;
    const readLegacy = (): AppState | null => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as AppState;
        if (parsed && Array.isArray(parsed.wallets) && Array.isArray(parsed.transactions)) return parsed;
      } catch { /* ignore */ }
      return null;
    };

    (async () => {
      // 1) who is this?
      let me: SessionInfo | null = null;
      try {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        if (meRes.status === 401) {
          // Never hard-redirect from the login page itself (infinite reload).
          if (window.location.pathname.startsWith("/login")) {
            setUser(null);
            setSyncStatus("local");
            setMounted(true);
            return;
          }
          window.location.replace("/login");
          return;
        }
        if (meRes.ok) me = (await meRes.json()).user ?? null;
      } catch {
        me = null;
      }
      if (cancelled) return;

      // 2) load their data (or seed a brand-new account)
      let initial: AppState | null = null;
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (res.ok) {
          initial = ((await res.json()) as { state: AppState }).state;
        } else if (res.status === 404) {
          const legacy = readLegacy();
          initial = legacy ?? buildSeed();
          // persist immediately so the account is seeded once
          fetch("/api/state", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ state: initial }),
          }).catch(() => setSyncStatus("offline"));
        } else if (res.status === 401) {
          window.location.replace("/login");
          return;
        }
      } catch {
        initial = readLegacy(); // network down → work from local cache
        if (!cancelled) setSyncStatus("offline");
      }
      if (cancelled) return;

      const fallback = initial ?? buildSeed();
      setUser(me);
      setState(fallback);
      if (!me) setSyncStatus("local");
      else setSyncStatus((s) => (s === "offline" ? "offline" : "synced"));
      setMounted(true);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Local cache on every change + debounced cloud save
  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* quota — ignore */ }
    if (!user) return;
    setSyncStatus((s) => (s === "local" ? s : "syncing"));
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch("/api/state", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ state }),
        });
        setSyncStatus(res.ok ? "synced" : "offline");
      } catch {
        setSyncStatus("offline");
      }
    }, 700);
    return () => window.clearTimeout(t);
  }, [state, mounted, user]);

  const signOut = useCallback(() => {
    fetch("/api/auth/logout", { method: "POST" }).finally(() => {
      window.location.href = "/login";
    });
  }, []);

  const deleteAccount = useCallback(async () => {
    await fetch("/api/auth/account", { method: "DELETE" });
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    window.location.href = "/login";
  }, []);

  const toast = useCallback((message: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  const balances = useMemo(() => computeBalances(state), [state]);
  const totalBalance = useMemo(
    () => state.wallets.reduce((s, w) => s + (balances[w.id] ?? 0), 0),
    [state.wallets, balances]
  );
  const cashOnHand = useMemo(
    () => state.wallets.filter((w) => w.type === "cash").reduce((s, w) => s + (balances[w.id] ?? 0), 0),
    [state.wallets, balances]
  );

  const openQuickAdd = useCallback((type: QuickAddType = "expense", edit: Transaction | null = null) => {
    setQuickAdd({ open: true, type, edit });
  }, []);
  const closeQuickAdd = useCallback(() => setQuickAdd((q) => ({ ...q, open: false, edit: null })), []);

  // ---------- transactions ----------
  const addTransaction = useCallback((tx: Omit<Transaction, "id" | "createdAt">) => {
    setState((s) => {
      const next: Transaction = { ...tx, id: uid("tx"), createdAt: new Date().toISOString() };
      let goals = s.goals;
      if (next.goalId) {
        goals = s.goals.map((g) => (g.id === next.goalId ? { ...g, saved: g.saved + next.amount } : g));
      }
      return { ...s, transactions: [...s.transactions, next], goals };
    });
  }, []);

  const addTransactionsBulk = useCallback((txs: Array<Omit<Transaction, "id" | "createdAt">>) => {
    if (txs.length === 0) return;
    setState((s) => ({
      ...s,
      transactions: [
        ...s.transactions,
        ...txs.map((tx) => ({ ...tx, id: uid("tx"), createdAt: new Date().toISOString() })),
      ],
    }));
  }, []);

    const updateTransaction = useCallback((id: string, patch: Partial<Transaction>) => {
    setState((s) => {
      const prevTx = s.transactions.find((t) => t.id === id);
      if (!prevTx) return s;
      const merged: Transaction = { ...prevTx, ...patch };
      let goals = s.goals;
      // goal delta handling when the linked amount/goal changes
      if (prevTx.goalId !== merged.goalId || prevTx.amount !== merged.amount) {
        goals = goals.map((g) => {
          let saved = g.saved;
          if (prevTx.goalId === g.id) saved -= prevTx.amount;
          if (merged.goalId === g.id) saved += merged.amount;
          return saved === g.saved ? g : { ...g, saved: Math.max(0, saved) };
        });
      }
      return {
        ...s,
        transactions: s.transactions.map((t) => (t.id === id ? merged : t)),
        goals,
      };
    });
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setState((s) => {
      const prevTx = s.transactions.find((t) => t.id === id);
      let goals = s.goals;
      if (prevTx?.goalId) {
        goals = s.goals.map((g) =>
          g.id === prevTx.goalId ? { ...g, saved: Math.max(0, g.saved - prevTx.amount) } : g
        );
      }
      return { ...s, transactions: s.transactions.filter((t) => t.id !== id), goals };
    });
  }, []);

  // ---------- wallets ----------
  const addWallet = useCallback((w: Omit<Wallet, "id" | "createdAt">) => {
    setState((s) => ({
      ...s,
      wallets: [...s.wallets, { ...w, id: uid("w"), createdAt: new Date().toISOString() }],
    }));
  }, []);

  const updateWallet = useCallback((id: string, patch: Partial<Wallet>) => {
    setState((s) => ({
      ...s,
      wallets: s.wallets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  }, []);

  const deleteWallet = useCallback((id: string) => {
    setState((s) => ({
      wallets: s.wallets.filter((w) => w.id !== id),
      transactions: s.transactions.filter((t) => t.walletId !== id && t.toWalletId !== id),
      budgets: s.budgets,
      bills: s.bills.map((b) => (b.walletId === id ? { ...b, walletId: undefined } : b)),
      goals: s.goals,
    }));
  }, []);

  const syncWallet = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      wallets: s.wallets.map((w) =>
        w.id === id ? { ...w, lastSync: new Date().toISOString() } : w
      ),
    }));
  }, []);

  // ---------- budgets ----------
  const setBudget = useCallback((categoryId: string, limit: number) => {
    setState((s) => {
      const existing = s.budgets.find((b) => b.categoryId === categoryId);
      if (existing) {
        return { ...s, budgets: s.budgets.map((b) => (b.categoryId === categoryId ? { ...b, limit } : b)) };
      }
      return { ...s, budgets: [...s.budgets, { id: uid("bud"), categoryId, limit }] };
    });
  }, []);

  const deleteBudget = useCallback((id: string) => {
    setState((s) => ({ ...s, budgets: s.budgets.filter((b) => b.id !== id) }));
  }, []);

  // ---------- goals ----------
  const addGoal = useCallback((g: Omit<Goal, "id" | "createdAt" | "saved"> & { saved?: number }) => {
    setState((s) => ({
      ...s,
      goals: [...s.goals, { ...g, saved: g.saved ?? 0, id: uid("goal"), createdAt: new Date().toISOString() }],
    }));
  }, []);

  const updateGoal = useCallback((id: string, patch: Partial<Goal>) => {
    setState((s) => ({ ...s, goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) }));
  }, []);

  const deleteGoal = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      goals: s.goals.filter((g) => g.id !== id),
      transactions: s.transactions.map((t) => (t.goalId === id ? { ...t, goalId: undefined } : t)),
    }));
  }, []);

  const contributeGoal = useCallback((goalId: string, amount: number, walletId: string, note?: string) => {
    setState((s) => {
      const goal = s.goals.find((g) => g.id === goalId);
      if (!goal || amount <= 0) return s;
      const tx: Transaction = {
        id: uid("tx"),
        type: "expense",
        amount,
        categoryId: "savings",
        walletId,
        date: new Date().toISOString().slice(0, 10),
        note: note || `${goal.name} contribution`,
        goalId,
        createdAt: new Date().toISOString(),
      };
      return {
        ...s,
        transactions: [...s.transactions, tx],
        goals: s.goals.map((g) => (g.id === goalId ? { ...g, saved: g.saved + amount } : g)),
      };
    });
  }, []);

  // ---------- bills ----------
  const addBill = useCallback((b: Omit<Bill, "id" | "createdAt">) => {
    setState((s) => ({
      ...s,
      bills: [...s.bills, { ...b, id: uid("bill"), createdAt: new Date().toISOString() }],
    }));
  }, []);

  const updateBill = useCallback((id: string, patch: Partial<Bill>) => {
    setState((s) => ({ ...s, bills: s.bills.map((b) => (b.id === id ? { ...b, ...patch } : b)) }));
  }, []);

  const deleteBill = useCallback((id: string) => {
    setState((s) => ({ ...s, bills: s.bills.filter((b) => b.id !== id) }));
  }, []);

  const payBill = useCallback((billId: string) => {
    setState((s) => {
      const bill = s.bills.find((b) => b.id === billId);
      if (!bill) return s;
      const tx: Transaction = {
        id: uid("tx"),
        type: "expense",
        amount: bill.amount,
        categoryId: bill.categoryId,
        walletId: bill.walletId ?? s.wallets[0]?.id,
        date: new Date().toISOString().slice(0, 10),
        merchant: bill.name,
        note: `Bill payment – ${bill.name}`,
        billId: bill.id,
        createdAt: new Date().toISOString(),
      };
      if (!tx.walletId) return s;
      return { ...s, transactions: [...s.transactions, tx] };
    });
  }, []);

  // ---------- data management ----------
  const resetDemoData = useCallback(() => setState(buildSeed()), []);
  const clearAllData = useCallback(() => setState(EMPTY_STATE), []);

  const value: Store = {
    state, mounted, user, syncStatus, signOut, deleteAccount, balances, totalBalance, cashOnHand,
    quickAdd, openQuickAdd, closeQuickAdd, toast, toasts,
    addTransaction, addTransactionsBulk, updateTransaction, deleteTransaction,
    addWallet, updateWallet, deleteWallet, syncWallet,
    setBudget, deleteBudget,
    addGoal, updateGoal, deleteGoal, contributeGoal,
    addBill, updateBill, deleteBill, payBill,
    resetDemoData, clearAllData,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used within <StoreProvider>");
  return ctx;
}
