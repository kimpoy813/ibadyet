import {
  UtensilsCrossed, ShoppingBasket, Bus, ShoppingBag, Zap, Home, HeartPulse,
  Clapperboard, GraduationCap, Users, Gift, CircleEllipsis, Briefcase, Laptop,
  Store, Percent, HandCoins, PiggyBank, ArrowLeftRight,
  Smartphone, Banknote, Landmark, Wallet, CreditCard, Building2,
  type LucideIcon,
} from "lucide-react";

export interface Category {
  id: string;
  name: string;
  icon: LucideIcon;
  color: string;
  type: "expense" | "income";
}

export const EXPENSE_CATEGORIES: Category[] = [
  { id: "food",          name: "Food & Dining",     icon: UtensilsCrossed, color: "#f97316", type: "expense" },
  { id: "groceries",     name: "Groceries",         icon: ShoppingBasket,  color: "#22c55e", type: "expense" },
  { id: "transport",     name: "Transportation",    icon: Bus,             color: "#3b82f6", type: "expense" },
  { id: "shopping",      name: "Shopping",          icon: ShoppingBag,     color: "#ec4899", type: "expense" },
  { id: "bills",         name: "Bills & Utilities", icon: Zap,             color: "#eab308", type: "expense" },
  { id: "housing",       name: "Housing & Rent",    icon: Home,            color: "#8b5cf6", type: "expense" },
  { id: "health",        name: "Health & Pharmacy", icon: HeartPulse,      color: "#ef4444", type: "expense" },
  { id: "entertainment", name: "Entertainment",     icon: Clapperboard,    color: "#06b6d4", type: "expense" },
  { id: "education",     name: "Education",         icon: GraduationCap,   color: "#6366f1", type: "expense" },
  { id: "family",        name: "Family & Kids",     icon: Users,           color: "#14b8a6", type: "expense" },
  { id: "gifts",         name: "Gifts & Donations", icon: Gift,            color: "#f43f5e", type: "expense" },
  { id: "others",        name: "Other Expenses",    icon: CircleEllipsis,  color: "#64748b", type: "expense" },
];

export const INCOME_CATEGORIES: Category[] = [
  { id: "salary",    name: "Salary",           icon: Briefcase, color: "#16a34a", type: "income" },
  { id: "freelance", name: "Freelance",        icon: Laptop,    color: "#0ea5e9", type: "income" },
  { id: "business",  name: "Business",         icon: Store,     color: "#f97316", type: "income" },
  { id: "interest",  name: "Interest & Divs",  icon: Percent,   color: "#8b5cf6", type: "income" },
  { id: "allowance", name: "Allowance & Gifts",icon: HandCoins, color: "#ec4899", type: "income" },
  { id: "savings",   name: "Savings Transfer", icon: PiggyBank, color: "#14b8a6", type: "income" },
];

export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export function categoryById(id: string): Category {
  if (id === "transfer") {
    return { id: "transfer", name: "Transfer", icon: ArrowLeftRight, color: "#64748b", type: "expense" };
  }
  return (
    ALL_CATEGORIES.find((c) => c.id === id) ??
    { id, name: "Other", icon: CircleEllipsis, color: "#64748b", type: "expense" }
  );
}

export const WALLET_ICONS: Record<string, LucideIcon> = {
  smartphone: Smartphone,
  banknote: Banknote,
  landmark: Landmark,
  wallet: Wallet,
  card: CreditCard,
  building: Building2,
};

export function walletIcon(key: string): LucideIcon {
  return WALLET_ICONS[key] ?? Wallet;
}
