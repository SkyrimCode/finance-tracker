// Transaction model helpers. Pure module (no Firebase), shared by the app and
// the migration, and runnable in Node for dry runs.
//
// users/{uid}/transactions/{txId}:
//   type: "income" | "expense" | "investment"
//   amount: number
//   date: "YYYY-MM-DD"
//   month: "YYYY-MM"
//   category: string
//   categorySource: "rules" | "ai" | "user"
//   note: string
//   investmentType?: "usStock" | ...   (investments only)
//   usdAmount?: number                  (US investments only)
//   createdAt, updatedAt: ISO strings
//   source?: { monthId, itemId, index } (only on migrated rows)

import { guessCategory } from "./categories.js";

export const TYPES = ["income", "expense", "investment"];

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const pad = (n) => String(n).padStart(2, "0");

// "March 2025" -> "2025-03" (null if unparseable)
export function monthKeyFromLabel(label) {
  const [name, year] = String(label || "").trim().split(/\s+/);
  const index = MONTH_NAMES.indexOf(name);
  if (index < 0 || !/^\d{4}$/.test(year || "")) return null;
  return `${year}-${pad(index + 1)}`;
}

// "2025-03" -> "March 2025"
export function monthLabelFromKey(key) {
  const [year, month] = String(key).split("-");
  return `${MONTH_NAMES[Number(month) - 1]} ${year}`;
}

// Local calendar date of a Date, as "YYYY-MM-DD"
export const toDateString = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// A date inside `monthKey` for a row: the given timestamp if it falls in that
// month, otherwise the 1st. (Old timestamps record the last edit, so they are
// only trusted when they land in the right month.)
export function dateInMonth(monthKey, timestamp) {
  if (timestamp) {
    const d = new Date(timestamp);
    if (!isNaN(d) && toDateString(d).startsWith(monthKey)) return toDateString(d);
  }
  return `${monthKey}-01`;
}

export const roundMoney = (n) => Math.round(n * 100) / 100;

const toList = (value) =>
  Array.isArray(value)
    ? value
    : value && typeof value === "object"
      ? Object.values(value)
      : [];

// ---------------------------------------------------------------------------
// Transactions -> month rows, in the shape the existing pages already use:
// { id: "2025-03", monthYear, income[], expense[], investment[], cumulative* }
// ---------------------------------------------------------------------------
export function groupByMonth(transactions) {
  const months = {};
  for (const [id, tx] of Object.entries(transactions || {})) {
    if (!tx || !TYPES.includes(tx.type) || !tx.month) continue;
    const row = (months[tx.month] ||= {
      id: tx.month,
      monthYear: monthLabelFromKey(tx.month),
      income: [],
      expense: [],
      investment: [],
    });
    row[tx.type].push({
      id,
      amount: tx.amount,
      remarks: tx.note || "",
      category: tx.category,
      categorySource: tx.categorySource,
      date: tx.date,
      timestamp: tx.date,
      createdAt: tx.createdAt,
      ...(tx.type === "investment"
        ? { type: tx.investmentType || "others", usdAmount: tx.usdAmount ?? null }
        : {}),
    });
  }
  const byDate = (a, b) =>
    String(a.date).localeCompare(String(b.date)) ||
    String(a.createdAt).localeCompare(String(b.createdAt));
  return Object.values(months)
    .map((row) => {
      TYPES.forEach((t) => row[t].sort(byDate));
      const sum = (list) => roundMoney(list.reduce((s, i) => s + (Number(i.amount) || 0), 0));
      return {
        ...row,
        cumulativeIncome: sum(row.income),
        cumulativeExpense: sum(row.expense),
        cumulativeInvestment: sum(row.investment),
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

// ---------------------------------------------------------------------------
// Migration: legacy user node -> new user node
// ---------------------------------------------------------------------------

const hasValue = (v) => v !== undefined && v !== null && String(v).trim() !== "";

// A card bill with nothing in it (created by the old "open a card" bug)
const isEmptyStatement = (s) =>
  !s || (!hasValue(s.totalDue) && !hasValue(s.amountPaid) && !s.billPaid);

function convertCards(cards) {
  let droppedEmptyStatements = 0;
  const out = {};
  for (const [cardId, card] of Object.entries(cards || {})) {
    const statements = {};
    for (const [key, s] of Object.entries(card.statements || {})) {
      if (isEmptyStatement(s)) droppedEmptyStatements++;
      else statements[key] = s;
    }
    out[cardId] = { ...card, statements: Object.keys(statements).length ? statements : null };
  }
  return { cards: out, droppedEmptyStatements };
}

// Totals per month and type straight from the legacy rows, used to verify.
export function legacyTotals(legacyNode) {
  const totals = {};
  for (const [key, month] of Object.entries(legacyNode?.accounts || {})) {
    if (key === "accountHistory") continue;
    const monthKey = monthKeyFromLabel(month?.monthYear);
    if (!monthKey) continue;
    for (const type of TYPES) {
      for (const item of toList(month[type])) {
        if (!item || !hasValue(item.amount) || isNaN(Number(item.amount))) continue;
        const t = (totals[monthKey] ||= { income: 0, expense: 0, investment: 0, count: 0 });
        t[type] = roundMoney(t[type] + Number(item.amount));
        t.count++;
      }
    }
  }
  return totals;
}

export function totalsFromTransactions(transactions) {
  const totals = {};
  for (const tx of Object.values(transactions || {})) {
    const t = (totals[tx.month] ||= { income: 0, expense: 0, investment: 0, count: 0 });
    t[tx.type] = roundMoney(t[tx.type] + Number(tx.amount));
    t.count++;
  }
  return totals;
}

// Compare two totals maps; returns a list of human-readable mismatches.
export function compareTotals(expected, actual) {
  const problems = [];
  const months = new Set([...Object.keys(expected), ...Object.keys(actual)]);
  for (const m of [...months].sort()) {
    const e = expected[m] || { income: 0, expense: 0, investment: 0, count: 0 };
    const a = actual[m] || { income: 0, expense: 0, investment: 0, count: 0 };
    for (const k of ["income", "expense", "investment", "count"]) {
      if (Math.abs(e[k] - a[k]) > 0.005) problems.push(`${m} ${k}: expected ${e[k]}, got ${a[k]}`);
    }
  }
  return problems;
}

/**
 * Convert one legacy user node ({ accounts, cards, accountHistory }) into the
 * new shape. Never mutates the input. `now` is injectable for tests.
 *
 * Returns { node, report } where node = { transactions, cards, legacyHistory }.
 */
export function convertLegacyUser(legacyNode, now = new Date().toISOString()) {
  const transactions = {};
  const report = {
    months: 0,
    duplicateMonths: [],
    unparseableMonths: 0,
    transactions: 0,
    skippedRows: 0,
    generatedIds: 0,
    datedFromTimestamp: 0,
    datedFirstOfMonth: 0,
    categories: {},
  };
  const monthsSeen = {};

  for (const [monthId, month] of Object.entries(legacyNode?.accounts || {})) {
    if (monthId === "accountHistory" || !month) continue;
    report.months++;
    const monthKey = monthKeyFromLabel(month.monthYear);
    if (!monthKey) {
      report.unparseableMonths++;
      continue;
    }
    monthsSeen[monthKey] = (monthsSeen[monthKey] || 0) + 1;
    if (monthsSeen[monthKey] === 2) report.duplicateMonths.push(month.monthYear);

    for (const type of TYPES) {
      toList(month[type]).forEach((item, index) => {
        if (!item || !hasValue(item.amount) || isNaN(Number(item.amount))) {
          report.skippedRows++;
          return;
        }
        // Keep the old row id when there is one; otherwise a stable id from
        // its position, so re-running the migration overwrites, not duplicates.
        let id = item.id;
        if (!id) {
          id = `m_${monthId}_${type[0]}${index}`;
          report.generatedIds++;
        }
        while (transactions[id]) id = `${id}_x`;

        const date = dateInMonth(monthKey, item.timestamp);
        const fromTimestamp =
          item.timestamp && !isNaN(new Date(item.timestamp)) &&
          toDateString(new Date(item.timestamp)) === date;
        if (fromTimestamp) report.datedFromTimestamp++;
        else report.datedFirstOfMonth++;

        const note = String(item.remarks || "").trim();
        const category = guessCategory(type, note);
        report.categories[`${type}: ${category}`] =
          (report.categories[`${type}: ${category}`] || 0) + 1;

        transactions[id] = {
          type,
          amount: roundMoney(Number(item.amount)),
          date,
          month: monthKey,
          category,
          categorySource: "rules",
          note,
          ...(type === "investment"
            ? {
                investmentType: item.type || "others",
                usdAmount: hasValue(item.usdAmount) ? Number(item.usdAmount) : null,
              }
            : {}),
          createdAt: item.timestamp || month.timestamp || now,
          updatedAt: now,
          source: { monthId, itemId: item.id || null, index },
        };
        report.transactions++;
      });
    }
  }

  const { cards, droppedEmptyStatements } = convertCards(legacyNode?.cards);
  report.cards = Object.keys(cards).length;
  report.droppedEmptyStatements = droppedEmptyStatements;

  const legacyHistory = {
    user: legacyNode?.accountHistory || null,
    accounts: legacyNode?.accounts?.accountHistory || null,
  };

  return { node: { transactions, cards, legacyHistory }, report };
}
