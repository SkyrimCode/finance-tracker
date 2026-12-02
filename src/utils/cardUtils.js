// Billing-cycle helpers for credit cards.
//
// A card has a statement day and a due day (1-31). When the due day is on or
// before the statement day, the bill is due in the month after the statement
// (e.g. statement on the 20th, due on the 8th of next month).
//
// Statements are stored under the month the bill is DUE ("YYYY-MM"). For cards
// whose bill is due in the same month as the statement this is the same key
// the app always used, so existing data keeps lining up.

const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

// Day `day` of month `month` (may be out of range, e.g. -1), clamped to the
// month's length so "31" means the last day in shorter months.
const dateOn = (year, month, day) => {
  const first = new Date(year, month, 1);
  const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(day, lastDay));
};

export const monthKeyOf = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

// The cycle whose statement is generated in the given month.
const cycleForStatementMonth = (year, month, stmtDay, dueDay) => {
  const statementDate = dateOn(year, month, stmtDay);
  const dueMonthOffset = dueDay > stmtDay ? 0 : 1;
  const dueDate = dateOn(
    statementDate.getFullYear(),
    statementDate.getMonth() + dueMonthOffset,
    dueDay
  );
  return { key: monthKeyOf(dueDate), statementDate, dueDate };
};

// True when nothing is owed on a statement: not entered, ₹0, or paid.
const isSettled = (statement = {}) => {
  const bill = Number(statement.totalDue) || 0;
  return (
    bill === 0 ||
    Boolean(statement.billPaid) ||
    (Number(statement.amountPaid) || 0) >= bill
  );
};

// The bill the user should be looking at as of `today`:
// - the most recent statement, while it is unpaid or not yet past due;
// - once it is settled and its due date has passed, the next cycle (whose
//   statement may not be generated yet), so a paid bill from last month
//   doesn't keep showing as "Fully Paid".
export function getCurrentCycle(card, today = new Date()) {
  const t = startOfDay(today);
  const stmtDay = Number(card?.statementDate);
  const dueDay = Number(card?.dueDate);
  if (!stmtDay || !dueDay) {
    return { key: monthKeyOf(t), statementDate: null, dueDate: null };
  }

  let latest = cycleForStatementMonth(t.getFullYear(), t.getMonth(), stmtDay, dueDay);
  if (t < latest.statementDate) {
    latest = cycleForStatementMonth(t.getFullYear(), t.getMonth() - 1, stmtDay, dueDay);
  }

  if (t > latest.dueDate && isSettled(card.statements?.[latest.key])) {
    return cycleForStatementMonth(
      latest.statementDate.getFullYear(),
      latest.statementDate.getMonth() + 1,
      stmtDay,
      dueDay
    );
  }
  return latest;
}

// The current bill and a status label/colour for it.
export function getBillStatus(card, today = new Date()) {
  const cycle = getCurrentCycle(card, today);
  const statement = card?.statements?.[cycle.key] || {};
  const bill = Number(statement.totalDue) || 0;
  const paid = Number(statement.amountPaid) || 0;
  const hasBill =
    statement.totalDue !== undefined &&
    statement.totalDue !== null &&
    statement.totalDue !== "";

  const result = { ...cycle, statement, bill, paid };

  if (!hasBill || bill === 0) {
    return { ...result, label: "No Bill Due", color: "text-gray-400 font-semibold" };
  }
  if (statement.billPaid || paid >= bill) {
    return { ...result, label: "Fully Paid", color: "text-green-600 font-semibold" };
  }
  if (!cycle.dueDate) return { ...result, label: null, color: "" };

  const daysLeft = Math.round((cycle.dueDate - startOfDay(today)) / DAY_MS);
  if (daysLeft < 0) {
    const late = -daysLeft;
    return {
      ...result,
      label: `Late by ${late} day${late === 1 ? "" : "s"}`,
      color: "text-red-700 font-semibold",
    };
  }
  if (daysLeft === 0) {
    return { ...result, label: "Due today", color: "text-red-600 font-semibold" };
  }
  const label = `Due in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`;
  if (daysLeft < 5) return { ...result, label, color: "text-red-500 font-semibold" };
  if (daysLeft <= 10) return { ...result, label, color: "text-orange-400 font-semibold" };
  return { ...result, label, color: "text-yellow-500 font-semibold" };
}

export const formatDueDate = (date) =>
  date?.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
