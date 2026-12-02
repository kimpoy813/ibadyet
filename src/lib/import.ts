import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "./categories";

/**
 * Statement / SMS-receipt parsing helpers.
 *
 * PH providers don't publish individual-account APIs, so the practical way to
 * get *real* data in today is: export a CSV statement (or paste an SMS
 * receipt) and import it — parsed, auto-categorized and de-duplicated here.
 * Everything is heuristic; the UI always shows an editable preview first.
 */

export interface ParsedRow {
  date: string; // yyyy-mm-dd
  merchant: string;
  amount: number; // absolute value, PHP
  type: "expense" | "income";
  categoryId: string;
}

/* ------------------------------ amounts ------------------------------ */

export function cleanAmount(raw: string): number | null {
  if (!raw) return null;
  let s = String(raw).trim();
  const negative = /^\(.*\)$/.test(s) || /-$/.test(s) || s.startsWith("-");
  s = s.replace(/[₱PphPHP,\s]/g, "").replace(/[()]/g, "").replace(/-$/, "").replace(/^-/, "");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return null;
  return negative ? -n : n;
}

/** First ₱/PHP-ish amount found in free text. */
function amountFromText(text: string): number | null {
  const m1 = text.match(/(?:₱|PHP|php|Php)\s?([\d,]+(?:\.\d{1,2})?)/);
  if (m1) return cleanAmount(m1[1]);
  const m2 = text.match(/\b([\d,]+\.\d{2})\b/);
  if (m2) return cleanAmount(m2[1]);
  return null;
}

/* ------------------------------ dates -------------------------------- */

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

/** Parse loose PH-ish date strings into yyyy-mm-dd. Returns null if unclear. */
export function parseDateLoose(text: string): string | null {
  // ISO first
  const iso = text.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  // "Dec 2, 2026" / "2 December 2026"
  const mName = text.match(/(\d{1,2})\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?,?\s+(\d{2,4})/i);
  if (mName) {
    const mi = MONTHS[mName[2].toLowerCase().replace(/\.$/, "").slice(0, 3)];
    const yr = mName[3].length === 2 ? 2000 + parseInt(mName[3], 10) : parseInt(mName[3], 10);
    return `${yr}-${pad2(mi)}-${pad2(parseInt(mName[1], 10))}`;
  }
  const mName2 = text.match(/(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2}),?\s+(\d{2,4})/i);
  if (mName2) {
    const mi = MONTHS[mName2[1].toLowerCase().replace(/\.$/, "").slice(0, 3)];
    const yr = mName2[3].length === 2 ? 2000 + parseInt(mName2[3], 10) : parseInt(mName2[3], 10);
    return `${yr}-${pad2(mi)}-${pad2(parseInt(mName2[2], 10))}`;
  }

  // 01/02/2026 — PH convention is MM/DD/YYYY; disambiguate when a part > 12
  const mNum = text.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/);
  if (mNum) {
    let a = parseInt(mNum[1], 10);
    let b = parseInt(mNum[2], 10);
    const yr = mNum[3].length === 2 ? 2000 + parseInt(mNum[3], 10) : parseInt(mNum[3], 10);
    if (a > 12 && b <= 12) [a, b] = [b, a]; // was DD/MM → normalize
    if (a >= 1 && a <= 12 && b >= 1 && b <= 31) return `${yr}-${pad2(a)}-${pad2(b)}`;
    return null;
  }
  return null;
}

/* ---------------------------- categorizer ---------------------------- */

const EXPENSE_KEYWORDS: Array<[RegExp, string]> = [
  [/puregold|savemore|hypermarket|supermarket|robinsons|sm retail|public market|grocer|rockland|d\.?i\.? stores/i, "groceries"],
  [/jollibee|mcdonald|mcdo|mang inasal|greenwich|chowking|kfc|starbucks|coffee|7-?eleven|shakey|pizza|tea\.? ?pinoy|foodpanda|grabfood|too\.?you|chowking/i, "food"],
  [/grab|angkas|joyride|lala?move|petron|shell|caltex|phoenix fuel|gasoline|park|tricycle|jeepney|bus|mrt|lrt|tnvs|move it/i, "transport"],
  [/meralco|vector two|power corp|pldt|globe (telecom|lines)|converge|firstleco|primewater|distilleries|bayantel/i, "bills"],
  [/pharmacy|mercury drug|watsons|southstar|rose pharm|hospital|clinic|diagnostic|laboratory|health/i, "health"],
  [/shopee|lazada|tiki tiki|zalora|uniqlo|miniso|national bookstore|mall|ayala|sm.? ?dept/i, "shopping"],
  [/tuition|school|university|enroll|course|udemy|coursera|books?/i, "education"],
  [/rent|condo|association dues|landlord/i, "housing"],
  [/netflix|spotify|youtube premium|cinema|sm cinema|concert|ticket/i, "entertainment"],
  [/gift|donation|tithe|church|cemetery/i, "gifts"],
  [/tuition|merienda|allowance kids|baby/i, "family"],
];

const INCOME_KEYWORDS: Array<[RegExp, string]> = [
  [/payroll|salary|sweldo/i, "salary"],
  [/freelance|upwork|fiverr|contract/i, "freelance"],
  [/interest|dividend/i, "interest"],
  [/allowance|regalo|gift/i, "allowance"],
  [/refund|cashback|rebate/i, "interest"],
];

export function guessCategoryId(merchant: string, type: "expense" | "income" = "expense"): string {
  const m = merchant.trim();
  if (type === "income") {
    for (const [re, cat] of INCOME_KEYWORDS) if (re.test(m)) return cat;
    return "salary";
  }
  for (const [re, cat] of EXPENSE_KEYWORDS) if (re.test(m)) return cat;
  return "others";
}

export function validExpenseCategory(id: string) {
  return EXPENSE_CATEGORIES.some((c) => c.id === id);
}
export function validIncomeCategory(id: string) {
  return INCOME_CATEGORIES.some((c) => c.id === id);
}

/* --------------------------- SMS receipt ----------------------------- */

export interface SmsGuess extends ParsedRow {}

/** Best-effort parse of a GCash/Maya-style receipt SMS. User confirms before saving. */
export function parseSmsReceipt(text: string): SmsGuess | null {
  const raw = text.trim();
  if (raw.length < 12) return null;
  const amount = amountFromText(raw);
  if (amount === null) return null;

  let type: "expense" | "income" = "expense";
  if (/received|receive|credited|cash[\s-]?in|added to your|deposit/i.test(raw)) type = "income";
  else if (/paid|sent|payment|debited|cash[\s-]?out|purchase|withdrew|bought|transfer(?:red)? out|sent to/i.test(raw)) type = "expense";
  else if (/\bfrom\b/i.test(raw) && !/\bto\b/i.test(raw)) type = "income";

  // Merchant: text after "to"/"at"/"from" up to common trailing junk
  let merchant = "";
  const mto = raw.match(/\b(?:to|at)\s+([A-Za-z0-9*'&.\- ]{3,48})/i);
  const mfrom = raw.match(/\bfrom\s+([A-Za-z0-9*'&.\- ]{3,48})/i);
  const grab = type === "income" ? mfrom ?? mto : mto ?? mfrom;
  if (grab) {
    merchant = grab[1]
      .replace(/\s{2,}/g, " ")
      .split(/\s{2,}| on | via | ref | txn | transaction | at \d/i)[0]
      .replace(/[.\s]+$/, "")
      .trim();
  }
  if (!merchant) merchant = "SMS import";

  const date = parseDateLoose(raw) ?? new Date().toISOString().slice(0, 10);
  return { date, merchant, amount: Math.abs(amount), type, categoryId: guessCategoryId(merchant, type) };
}

/* --------------------------- CSV statement --------------------------- */

/** Split a CSV line, honoring double-quoted fields. */
export function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = false;
      } else cur += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur); cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

export interface CsvParseResult {
  rows: ParsedRow[];
  mapping: string; // human-readable description of column mapping used
  skipped: Array<{ line: number; reason: string }>;
}

const findCol = (headers: string[], patterns: RegExp[]) => {
  const h = headers.map((x) => x.toLowerCase());
  for (const p of patterns) {
    const i = h.findIndex((x) => p.test(x));
    if (i >= 0) return i;
  }
  return -1;
};

export function parseCsvStatement(text: string): CsvParseResult {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const skipped: CsvParseResult["skipped"] = [];
  if (lines.length === 0) return { rows: [], mapping: "empty file", skipped };

  // Header detection: first row with ≥2 alphabetic cells and no parseable amount
  const first = splitCsvLine(lines[0]);
  const firstHasDate = first.some((c) => /date|posting|transaction/i.test(c));
  const firstHasAmountish = first.some((c) => /amount|debit|credit|withdraw|deposit|value/i.test(c));
  const headerRow = firstHasDate || firstHasAmountish;

  let colDate = -1, colDesc = -1, colDebit = -1, colCredit = -1, colAmount = -1;
  let dataLines: string[];
  if (headerRow) {
    const headers = first;
    colDate = findCol(headers, [/^(transaction\s*)?date/i, /posting/i, /init\.?\s*date/i]);
    colDesc = findCol(headers, [/desc|particular|detail|merchant|narration|narrative|remark|reference\s*no|memo/i]);
    colDebit = findCol(headers, [/debit|withdraw|money out|dr\b/i]);
    colCredit = findCol(headers, [/credit|deposit|money in|cr\b/i]);
    colAmount = findCol(headers, [/^amount/i, /^transaction\s*amount/i, /value/i]);
    dataLines = lines.slice(1);
  } else {
    // Positional fallback: date, description, amount
    colDate = 0; colDesc = 1; colAmount = 2;
    dataLines = lines;
  }

  const mappingParts: string[] = [];
  if (colDate >= 0) mappingParts.push("date");
  if (colDesc >= 0) mappingParts.push("description");
  if (colDebit >= 0 || colCredit >= 0) mappingParts.push("debit/credit columns");
  else if (colAmount >= 0) mappingParts.push("signed amount column");
  const mapping = headerRow ? `header: ${mappingParts.join(" + ")}` : "no header — assumed date, description, amount";

  const rows: ParsedRow[] = [];
  const baseLine = headerRow ? 2 : 1;
  dataLines.forEach((line, idx) => {
    const cells = splitCsvLine(line);
    const lineNo = baseLine + idx;

    const dateRaw = colDate >= 0 ? cells[colDate] ?? "" : "";
    const date = parseDateLoose(dateRaw);
    if (!date) { skipped.push({ line: lineNo, reason: "no readable date" }); return; }

    const desc = (colDesc >= 0 ? cells[colDesc] ?? "" : cells[1] ?? "").replace(/\s+/g, " ").trim();
    const merchant = (desc || "Imported").slice(0, 80);

    let amount: number | null = null;
    let type: "expense" | "income" = "expense";

    if (colDebit >= 0 || colCredit >= 0) {
      const debit = colDebit >= 0 ? cleanAmount(cells[colDebit] ?? "") : null;
      const credit = colCredit >= 0 ? cleanAmount(cells[colCredit] ?? "") : null;
      if (credit && Math.abs(credit) > 0) { amount = Math.abs(credit); type = "income"; }
      else if (debit && Math.abs(debit) > 0) { amount = Math.abs(debit); type = "expense"; }
    } else {
      const amt = cleanAmount(cells[colAmount >= 0 ? colAmount : 2] ?? "");
      if (amt !== null && amt !== 0) {
        type = amt < 0 ? "expense" : "income";
        amount = Math.abs(amt);
      }
    }

    if (amount === null) { skipped.push({ line: lineNo, reason: "no amount found" }); return; }

    rows.push({ date, merchant, amount, type, categoryId: guessCategoryId(merchant, type) });
  });

  return { rows, mapping, skipped };
}

/* ------------------------------ dedupe -------------------------------- */

function dedupeKey(date: string, amount: number, merchant: string) {
  const m = merchant.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim().slice(0, 28);
  return `${date}|${Math.abs(amount).toFixed(2)}|${m}`;
}

export function splitDuplicates<T extends { date: string; amount: number; merchant: string }>(
  rows: T[],
  existing: Array<{ date: string; amount: number; merchant?: string; note?: string }>
): { fresh: T[]; dupes: T[] } {
  const seen = new Set<string>();
  for (const t of existing) {
    seen.add(dedupeKey(t.date, t.amount, t.merchant || t.note || ""));
  }
  const fresh: T[] = [];
  const dupes: T[] = [];
  for (const r of rows) {
    const key = dedupeKey(r.date, r.amount, r.merchant);
    if (seen.has(key)) dupes.push(r);
    else { seen.add(key); fresh.push(r); }
  }
  return { fresh, dupes };
}
