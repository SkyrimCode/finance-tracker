// Utility to format numbers as INR currency
export function convertToInr(val, { decimals = 2 } = {}) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(Number(val) || 0);
}

// Short rupee amount for chart axes: ₹1.2L, ₹45K
export function compactInr(val) {
  const n = Number(val) || 0;
  const abs = Math.abs(n);
  if (abs >= 1e7) return `₹${+(n / 1e7).toFixed(1)}Cr`;
  if (abs >= 1e5) return `₹${+(n / 1e5).toFixed(1)}L`;
  if (abs >= 1e3) return `₹${+(n / 1e3).toFixed(1)}K`;
  return `₹${n}`;
}

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Sum the `amount` of every item in a list of income/expense/investment rows
export function sumAmounts(items) {
  if (!Array.isArray(items)) return 0;
  return items.reduce((sum, item) => sum + (Number(item?.amount) || 0), 0);
}

// ---- Month keys ("YYYY-MM") ----------------------------------------------

export const currentMonthKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

// Move a month key by n months (n may be negative)
export function shiftMonth(key, n) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return currentMonthKey(d);
}

// "Mar 2025" (or "Mar '25" when short)
export function monthShortLabel(key, { short = false } = {}) {
  const [y, m] = key.split("-").map(Number);
  const name = MONTH_NAMES[m - 1].slice(0, 3);
  return short ? `${name} '${String(y).slice(2)}` : `${name} ${y}`;
}

// "5 Mar" from "2025-03-05"
export function dayLabel(date) {
  if (!date) return "";
  const d = new Date(`${String(date).slice(0, 10)}T00:00:00`);
  if (isNaN(d)) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
