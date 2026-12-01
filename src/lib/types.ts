export type WalletType = "ewallet" | "cash" | "bank";
export type TxType = "expense" | "income" | "transfer";

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  color: string;
  icon: string; // key of WALLET_ICONS in categories.ts
  initialBalance: number;
  maskedNumber?: string;
  linked: boolean; // true = "connected" e-wallet/bank, false = manual/cash
  lastSync?: string | null;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  categoryId: string;
  walletId: string;
  toWalletId?: string; // transfer destination
  note?: string;
  merchant?: string;
  date: string; // yyyy-mm-dd
  goalId?: string; // set when a savings-goal contribution
  billId?: string; // set when paying a bill
  createdAt: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  limit: number; // monthly limit in PHP
}

export interface Goal {
  id: string;
  name: string;
  emoji: string;
  color: string;
  target: number;
  saved: number;
  deadline?: string | null;
  createdAt: string;
}

export interface Bill {
  id: string;
  name: string;
  amount: number;
  categoryId: string;
  dueDay: number; // day of month
  walletId?: string;
  autopay: boolean;
  createdAt: string;
}

export interface AppState {
  wallets: Wallet[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  bills: Bill[];
}
