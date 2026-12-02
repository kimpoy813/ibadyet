import type { AppState, Bill, Budget, Goal, Transaction, Wallet } from "./types";
import { toISODate } from "./utils";

/* Deterministic PRNG so the demo data is stable per day */
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => toISODate(d);
const dISO = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(Math.min(d, new Date(y, m, 0).getDate()))}`;

export function buildSeed(): AppState {
  const rng = mulberry32(20261201);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rng() * arr.length)];
  const amt = (lo: number, hi: number) => Math.round((lo + rng() * (hi - lo)) * 100) / 100;

  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1; // current month 1-12
  const todayStr = iso(now);
  const nowISO = now.toISOString();

  const t = (
    id: string, type: Transaction["type"], amount: number, categoryId: string,
    walletId: string, date: string, extra: Partial<Transaction> = {}
  ): Transaction => ({
    id, type, amount, categoryId, walletId, date, createdAt: `${date}T08:00:00.000Z`, ...extra,
  });

  const wallets: Wallet[] = [
    { id: "w-gcash", name: "GCash", type: "ewallet", color: "#8FD8C8", icon: "smartphone",
      initialBalance: 4200, maskedNumber: "•••• 4821", linked: true,
      lastSync: new Date(now.getTime() - 2 * 60 * 1000).toISOString(), createdAt: nowISO },
    { id: "w-maya", name: "Maya", type: "ewallet", color: "#8FD8C8", icon: "smartphone",
      initialBalance: 1650, maskedNumber: "•••• 9034", linked: true,
      lastSync: new Date(now.getTime() - 9 * 60 * 1000).toISOString(), createdAt: nowISO },
    { id: "w-cash", name: "Cash on Hand", type: "cash", color: "#8FD8C8", icon: "banknote",
      initialBalance: 750, linked: false, createdAt: nowISO },
    { id: "w-bdo", name: "BDO Savings", type: "bank", color: "#8FD8C8", icon: "landmark",
      initialBalance: 34000, maskedNumber: "•••• 2210", linked: true,
      lastSync: new Date(now.getTime() - 26 * 60 * 60 * 1000).toISOString(), createdAt: nowISO },
  ];

  const transactions: Transaction[] = [];
  let seq = 0;
  const nx = () => `seed-tx-${pad(seq++)}`;

  // Seed window: 5 months ago through today
  const months: Array<{ y: number; m: number }> = [];
  for (let back = 5; back >= 0; back--) {
    const d = new Date(y, m - 1 - back, 1);
    months.push({ y: d.getFullYear(), m: d.getMonth() + 1 });
  }

  // -------- Recurring monthly items --------
  for (const { y: yy, m: mm } of months) {
    const inMonth = (day: number) => {
      const dateStr = dISO(yy, mm, day);
      return dateStr <= todayStr; // don't fabricate future transactions
    };
    // Salary on the 1st and 15th (semi-monthly payday) → BDO
    if (inMonth(1)) transactions.push(t(nx(), "income", 26500, "salary", "w-bdo", dISO(yy, mm, 1), { merchant: "Payroll", note: "Semi-monthly salary" }));
    if (inMonth(15)) transactions.push(t(nx(), "income", 26500, "salary", "w-bdo", dISO(yy, mm, 15), { merchant: "Payroll", note: "Semi-monthly salary" }));
    // Payday wallet loads: BDO → GCash / Maya
    if (inMonth(1)) transactions.push(t(nx(), "transfer", 4000, "transfer", "w-bdo", dISO(yy, mm, 1), { toWalletId: "w-gcash", note: "GCash cash-in – payday load" }));
    if (inMonth(16)) transactions.push(t(nx(), "transfer", 4000, "transfer", "w-bdo", dISO(yy, mm, 16), { toWalletId: "w-gcash", note: "GCash cash-in – payday load" }));
    if (inMonth(15)) transactions.push(t(nx(), "transfer", 1800, "transfer", "w-bdo", dISO(yy, mm, 15), { toWalletId: "w-maya", note: "Maya top-up" }));
    // Rent on the 1st → BDO
    if (inMonth(1)) transactions.push(t(nx(), "expense", 9000, "housing", "w-bdo", dISO(yy, mm, 1), { merchant: "House rental", note: "Monthly rent", billId: "bill-rent" }));
    // Meralco around the 6th → BDO
    if (inMonth(6)) transactions.push(t(nx(), "expense", Math.round(1650 + rng() * 650), "bills", "w-bdo", dISO(yy, mm, 6), { merchant: "Meralco", note: "Electricity bill", billId: "bill-meralco" }));
    // Converge internet on the 12th → BDO
    if (inMonth(12)) transactions.push(t(nx(), "expense", 1499, "bills", "w-bdo", dISO(yy, mm, 12), { merchant: "Converge ICT", note: "Fiber internet 200 Mbps", billId: "bill-converge" }));
    // Netflix on the 1st → GCash
    if (inMonth(1)) transactions.push(t(nx(), "expense", 549, "entertainment", "w-gcash", dISO(yy, mm, 1), { merchant: "Netflix", note: "Standard plan", billId: "bill-netflix" }));
    // Globe postpaid on the 18th → GCash
    if (inMonth(18)) transactions.push(t(nx(), "expense", 999, "bills", "w-gcash", dISO(yy, mm, 18), { merchant: "Globe Telecom", note: "Postpaid plan", billId: "bill-globe" }));
    // ATM cash withdrawal on 14th & 27th → transfer BDO → Cash
    for (const day of [14, 27]) {
      if (inMonth(day)) transactions.push(t(nx(), "transfer", 2000, "transfer", "w-bdo", dISO(yy, mm, day), { toWalletId: "w-cash", note: "ATM withdrawal" }));
    }
    // Savings contributions on the 16th
    if (inMonth(16)) {
      transactions.push(t(nx(), "expense", 3000, "savings", "w-bdo", dISO(yy, mm, 16), { note: "Emergency Fund contribution", goalId: "goal-emergency" }));
      transactions.push(t(nx(), "expense", 2000, "savings", "w-bdo", dISO(yy, mm, 16), { note: "Laptop fund contribution", goalId: "goal-laptop" }));
      transactions.push(t(nx(), "expense", 1500, "savings", "w-gcash", dISO(yy, mm, 16), { note: "El Nido trip contribution", goalId: "goal-elnido" }));
    }
  }

  // One-off income events
  const oneOff = (yy: number, mm: number, day: number, amount: number, cat: string, wallet: string, merchant: string, note?: string) => {
    const dateStr = dISO(yy, mm, day);
    if (dateStr <= todayStr) transactions.push(t(nx(), "income", amount, cat, wallet, dateStr, { merchant, note }));
  };
  const lastMonth = new Date(y, m - 2, 1);
  oneOff(lastMonth.getFullYear(), lastMonth.getMonth() + 1, 9, 12500, "freelance", "w-bdo", "Freelance", "Logo design package");
  const twoMonthsAgo = new Date(y, m - 3, 1);
  oneOff(twoMonthsAgo.getFullYear(), twoMonthsAgo.getMonth() + 1, 22, 8000, "freelance", "w-bdo", "Freelance", "Social media kit");
  oneOff(y, m - 1, 20, 6500, "allowance", "w-gcash", "From Nanay", "Padala");

  // Starter savings deposits (before the window) so goals aren't near-zero
  const starter = new Date(y, m - 6, 15);
  const starterStr = iso(starter);
  transactions.push(t(nx(), "expense", 12000, "savings", "w-bdo", starterStr, { note: "Emergency Fund – initial deposit", goalId: "goal-emergency" }));
  transactions.push(t(nx(), "expense", 6000, "savings", "w-bdo", starterStr, { note: "Laptop fund – initial deposit", goalId: "goal-laptop" }));
  transactions.push(t(nx(), "expense", 4500, "savings", "w-gcash", starterStr, { note: "El Nido fund – initial deposit", goalId: "goal-elnido" }));

  // -------- Random day-to-day spending --------
  const expensePool: Array<{ cat: string; weight: number; lo: number; hi: number; merchants: string[] }> = [
    { cat: "food", weight: 26, lo: 65, hi: 480, merchants: ["Jollibee", "Mang Inasal", "Chowking", "McDonald's", "Starbucks", "Turo-turo", "7-Eleven", "Karinderya", "KFC", "Local café"] },
    { cat: "groceries", weight: 16, lo: 320, hi: 2400, merchants: ["Puregold", "SM Hypermarket", "Robinsons Supermarket", "Public Market", "Savemore", "Dizon Farms"] },
    { cat: "transport", weight: 16, lo: 15, hi: 340, merchants: ["Tricycle fare", "Jeepney fare", "Grab", "Bus fare", "Pedicab", "Petrol – Petron"] },
    { cat: "shopping", weight: 12, lo: 220, hi: 2800, merchants: ["Shopee", "Lazada", "SM Department Store", "Bench", "National Bookstore", "Uniqlo"] },
    { cat: "entertainment", weight: 7, lo: 120, hi: 750, merchants: ["SM Cinema", "Videoke house", "Steam", "Karaoke", "Convenience store snacks"] },
    { cat: "health", weight: 6, lo: 90, hi: 1600, merchants: ["Mercury Drug", "Watsons", "Rose Pharmacy", "Clinic consult"] },
    { cat: "family", weight: 6, lo: 150, hi: 1200, merchants: ["School supplies", "Allowance for kids", "Merry Mart", "Toy Kingdom"] },
    { cat: "others", weight: 11, lo: 45, hi: 900, merchants: ["Load / e-load", "Haircut", "Laundry", "Padala fee", "Paluwagan", "Miscellaneous"] },
  ];
  const totalWeight = expensePool.reduce((s, p) => s + p.weight, 0);
  const drawCategory = () => {
    let roll = rng() * totalWeight;
    for (const p of expensePool) {
      roll -= p.weight;
      if (roll <= 0) return p;
    }
    return expensePool[0];
  };

  const start = new Date(months[0].y, months[0].m - 1, 1);
  for (let d = new Date(start); iso(d) <= todayStr; d.setDate(d.getDate() + 1)) {
    if (rng() > 0.55) continue;
    const dateStr = iso(d);
    const n = rng() < 0.35 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const p = drawCategory();
      const walletRoll = rng();
      const walletId = walletRoll < 0.5 ? "w-gcash" : walletRoll < 0.62 ? "w-maya" : walletRoll < 0.88 ? "w-cash" : "w-bdo";
      transactions.push(t(nx(), "expense", amt(p.lo, p.hi), p.cat, walletId, dateStr, {
        merchant: pick(p.merchants),
      }));
    }
  }

  // A couple of recent transfers for the wallets screen
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  transactions.push(t(nx(), "transfer", 800, "transfer", "w-cash", iso(yesterday), { toWalletId: "w-maya", note: "Maya wallet top-up" }));

  transactions.sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date.localeCompare(b.date)));

  // -------- Budgets (monthly, PHP) --------
  const budgets: Budget[] = [
    { id: "bud-housing", categoryId: "housing", limit: 9000 },
    { id: "bud-bills", categoryId: "bills", limit: 4500 },
    { id: "bud-food", categoryId: "food", limit: 5000 },
    { id: "bud-groceries", categoryId: "groceries", limit: 6000 },
    { id: "bud-transport", categoryId: "transport", limit: 2500 },
    { id: "bud-shopping", categoryId: "shopping", limit: 3000 },
    { id: "bud-entertainment", categoryId: "entertainment", limit: 1500 },
    { id: "bud-health", categoryId: "health", limit: 1200 },
  ];

  // -------- Savings goals (saved = sum of goal-tagged txs) --------
  const savedFor = (goalId: string) =>
    transactions.filter((tx) => tx.goalId === goalId).reduce((s, tx) => s + tx.amount, 0);

  const goals: Goal[] = [
    { id: "goal-emergency", name: "Emergency Fund", emoji: "🛟", color: "#4FBFA8", target: 60000, saved: savedFor("goal-emergency"), deadline: null, createdAt: nowISO },
    { id: "goal-laptop", name: "New Laptop", emoji: "💻", color: "#8FD8C8", target: 65000, saved: savedFor("goal-laptop"), deadline: dISO(y, m + 4 > 12 ? 12 : m + 4, 30), createdAt: nowISO },
    { id: "goal-elnido", name: "El Nido Trip", emoji: "🏝️", color: "#8FD8C8", target: 25000, saved: savedFor("goal-elnido"), deadline: dISO(y + 1, 4, 30), createdAt: nowISO },
  ];

  // Fix laptop deadline overflow (m + 4 can exceed December)
  const lapDeadline = new Date(y, m - 1 + 4, 30);
  goals[1].deadline = iso(lapDeadline);

  // -------- Bills --------
  const bills: Bill[] = [
    { id: "bill-rent", name: "House Rent", amount: 9000, categoryId: "housing", dueDay: 1, walletId: "w-bdo", autopay: false, createdAt: nowISO },
    { id: "bill-meralco", name: "Meralco Electricity", amount: 1900, categoryId: "bills", dueDay: 10, walletId: "w-bdo", autopay: true, createdAt: nowISO },
    { id: "bill-converge", name: "Converge Internet", amount: 1499, categoryId: "bills", dueDay: 12, walletId: "w-bdo", autopay: true, createdAt: nowISO },
    { id: "bill-globe", name: "Globe Postpaid", amount: 999, categoryId: "bills", dueDay: 18, walletId: "w-gcash", autopay: false, createdAt: nowISO },
    { id: "bill-netflix", name: "Netflix", amount: 549, categoryId: "entertainment", dueDay: 1, walletId: "w-gcash", autopay: true, createdAt: nowISO },
  ];

  return { wallets, transactions, budgets, goals, bills };
}

export const EMPTY_STATE: AppState = {
  wallets: [],
  transactions: [],
  budgets: [],
  goals: [],
  bills: [],
};
