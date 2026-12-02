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
  type: "expense" | "income";
}

export const EXPENSE_CATEGORIES: Category[] = [
  { id: "food",          name: "Food & Dining",     icon: UtensilsCrossed, type: "expense" },
  { id: "groceries",     name: "Groceries",         icon: ShoppingBasket, type: "expense" },
  { id: "transport",     name: "Transportation",    icon: Bus, type: "expense" },
  { id: "shopping",      name: "Shopping",          icon: ShoppingBag, type: "expense" },
  { id: "bills",         name: "Bills & Utilities", icon: Zap, type: "expense" },
  { id: "housing",       name: "Housing & Rent",    icon: Home, type: "expense" },
  { id: "health",        name: "Health & Pharmacy", icon: HeartPulse, type: "expense" },
  { id: "entertainment", name: "Entertainment",     icon: Clapperboard, type: "expense" },
  { id: "education",     name: "Education",         icon: GraduationCap, type: "expense" },
  { id: "family",        name: "Family & Kids",     icon: Users, type: "expense" },
  { id: "gifts",         name: "Gifts & Donations", icon: Gift, type: "expense" },
  { id: "others",        name: "Other Expenses",    icon: CircleEllipsis, type: "expense" },
];

export const INCOME_CATEGORIES: Category[] = [
  { id: "salary",    name: "Salary",           icon: Briefcase, type: "income" },
  { id: "freelance", name: "Freelance",        icon: Laptop, type: "income" },
  { id: "business",  name: "Business",         icon: Store, type: "income" },
  { id: "interest",  name: "Interest & Divs",  icon: Percent, type: "income" },
  { id: "allowance", name: "Allowance & Gifts",icon: HandCoins, type: "income" },
  { id: "savings",   name: "Savings Transfer", icon: PiggyBank, type: "income" },
];

export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export function categoryById(id: string): Category {
  if (id === "transfer") {
    return { id: "transfer", name: "Transfer", icon: ArrowLeftRight, type: "expense" };
  }
  return (
    ALL_CATEGORIES.find((c) => c.id === id) ??
    { id, name: "Other", icon: CircleEllipsis, type: "expense" }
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
