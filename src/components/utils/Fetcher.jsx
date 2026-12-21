import app, { auth } from "../../firebase";
import {
  getDatabase,
  ref,
  get,
  push,
  update,
  query,
  orderByChild,
  equalTo,
  endBefore,
} from "firebase/database";
import { onAuthStateChanged } from "firebase/auth";
import {
  TYPES,
  dateInMonth,
  groupByMonth,
  monthKeyFromLabel,
  roundMoney,
  toDateString,
} from "../../data/transactions";
import { guessCategory, INVESTMENT_CATEGORY } from "../../data/categories";

const db = getDatabase(app);

// Every account's data lives under its Firebase uid.
export const userPath = (user) => `users/${user.uid}`;

// IDs from the URL end up in database paths, so only the shapes the app
// creates are accepted. Anything else ("a%2Fb" decoding to "a/b", or ".#$[]"
// that the SDK rejects) is treated as not found instead of reaching Firebase.
const CARD_ID = /^[A-Za-z0-9_-]{1,40}$/; // Firebase push keys
const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/; // "2025-03"
export const isCardId = (value) => CARD_ID.test(String(value ?? ""));
export const isMonthKey = (value) => MONTH_KEY.test(String(value ?? ""));
const assertId = (valid, what) => {
  if (!valid) throw new Error(`That ${what} doesn't exist.`);
};

const requireUser = async () => {
  await auth.authStateReady();
  if (!auth.currentUser) throw new Error("You are not signed in.");
  return auth.currentUser;
};

const transactionsRef = (user) => ref(db, `${userPath(user)}/transactions`);

// Transactions of one month as { id: tx }
const getMonthTransactions = async (user, monthKey) => {
  const snapshot = await get(
    query(transactionsRef(user), orderByChild("month"), equalTo(monthKey))
  );
  return snapshot.val() || {};
};

// Month rows (built from transactions) once the user is known. Returns an
// unsubscribe function so callers can clean up the auth listener in useEffect.
export const fetchRowsData = (setRows, setIsLoading) => {
  return onAuthStateChanged(auth, async (user) => {
    try {
      if (user) {
        const snapshot = await get(transactionsRef(user));
        setRows(groupByMonth(snapshot.val()));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  });
};

// All month rows
export const fetchAccountRows = async () => {
  const user = await requireUser();
  return groupByMonth((await get(transactionsRef(user))).val());
};

// One month row by its key ("2025-03"), or null if it has no transactions
export const fetchAccountRecord = async (monthKey) => {
  if (!isMonthKey(monthKey)) return null;
  const user = await requireUser();
  const rows = groupByMonth(await getMonthTransactions(user, monthKey));
  return rows[0] || null;
};

// How many months of edit history saveMonth keeps
const HISTORY_MONTHS = 12;

const hasAmount = (item) =>
  item &&
  item.amount !== undefined &&
  item.amount !== null &&
  String(item.amount).trim() !== "" &&
  !isNaN(Number(item.amount));

/**
 * Save the month form as transactions.
 * values: { monthYear, income[], expense[], investment[] } (form rows)
 * originalMonthKey: the month being edited, or null when creating.
 * Returns { monthKey, count } — count 0 means every entry was removed.
 */
export async function saveMonth(values, originalMonthKey = null) {
  const user = await requireUser();
  if (originalMonthKey !== null) assertId(isMonthKey(originalMonthKey), "month");
  const monthKey = monthKeyFromLabel(values.monthYear);
  if (!isMonthKey(monthKey)) throw new Error("Please pick a valid month.");

  // One month = one page: refuse to create (or move onto) a month that
  // already has entries.
  if (monthKey !== originalMonthKey) {
    const clash = await getMonthTransactions(user, monthKey);
    if (Object.keys(clash).length) {
      throw new Error(
        `${values.monthYear} already exists. Open it from the list to edit it.`
      );
    }
  }

  const existing = originalMonthKey
    ? await getMonthTransactions(user, originalMonthKey)
    : {};
  const base = `${userPath(user)}/transactions`;
  const now = new Date().toISOString();
  // Date for a new entry: today when editing the current month, otherwise
  // the month's latest date so far, so it sorts as the newest entry
  const today = toDateString(new Date());
  const latestInMonth = Object.values(existing)
    .map((tx) => tx.date)
    .filter((d) => d && String(d).startsWith(monthKey))
    .reduce((max, d) => (d > max ? d : max), `${monthKey}-01`);
  const newEntryDate = (item) =>
    item.timestamp
      ? dateInMonth(monthKey, item.timestamp)
      : today.startsWith(monthKey)
        ? today
        : latestInMonth;
  const updates = {};
  const kept = new Set();
  const changes = [];

  for (const type of TYPES) {
    for (const item of values[type] || []) {
      if (!hasAmount(item)) continue;
      const prev = item.id ? existing[item.id] : null;
      const id = prev ? item.id : push(ref(db, base)).key;
      kept.add(id);

      const note = String(item.remarks || "").trim();
      let category;
      let categorySource;
      if (type === "investment") {
        category = INVESTMENT_CATEGORY;
        categorySource = "rules";
      } else if (item.category) {
        category = item.category;
        // Unchanged category keeps its origin; a new pick is the user's
        categorySource =
          prev && prev.category === item.category ? prev.categorySource : "user";
      } else {
        category = guessCategory(type, note);
        categorySource = "rules";
      }

      const tx = {
        type,
        amount: roundMoney(Number(item.amount)),
        date: prev && prev.month === monthKey ? prev.date : newEntryDate(item),
        month: monthKey,
        category,
        categorySource,
        note,
        investmentType: type === "investment" ? item.type || "others" : null,
        usdAmount:
          type === "investment" && hasAmount({ amount: item.usdAmount })
            ? Number(item.usdAmount)
            : null,
        createdAt: prev?.createdAt || now,
        updatedAt: now,
        source: prev?.source || null,
      };
      updates[`${base}/${id}`] = tx;

      if (!prev) changes.push({ change: "CREATED", type, note, amount: tx.amount });
      else if (prev.amount !== tx.amount || prev.note !== note || prev.category !== category) {
        changes.push({ change: "UPDATED", type, note, amount: tx.amount, prevAmount: prev.amount });
      }
    }
  }

  if (kept.size === 0 && !originalMonthKey) {
    throw new Error("Add at least one entry with an amount.");
  }

  for (const [id, prev] of Object.entries(existing)) {
    if (!kept.has(id)) {
      updates[`${base}/${id}`] = null;
      changes.push({ change: "DELETED", type: prev.type, note: prev.note, amount: prev.amount });
    }
  }

  if (changes.length) {
    const historyPath = `${userPath(user)}/history`;
    const historyKey = push(ref(db, historyPath)).key;
    updates[`${historyPath}/${historyKey}`] = {
      at: now,
      month: monthKey,
      changes,
    };
    // Keep only the last 12 months of history: entries older than that are
    // removed in the same write
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - HISTORY_MONTHS);
    const stale = await get(
      query(ref(db, historyPath), orderByChild("at"), endBefore(cutoff.toISOString()))
    );
    for (const id of Object.keys(stale.val() || {})) {
      updates[`${historyPath}/${id}`] = null;
    }
  }

  // One atomic write: all rows of the month change together or not at all
  await update(ref(db), updates);
  return { monthKey, count: kept.size };
}

// ---- Cards ---------------------------------------------------------------

const cardsPath = (user) => `${userPath(user)}/cards`;

// All cards as [{ id, ...card }]
export const fetchCards = async () => {
  const user = await requireUser();
  const data = (await get(ref(db, cardsPath(user)))).val() || {};
  return Object.entries(data).map(([id, card]) => ({ id, ...card }));
};

// One card, or null if it doesn't exist
export const fetchCard = async (cardId) => {
  if (!isCardId(cardId)) return null;
  const user = await requireUser();
  const card = (await get(ref(db, `${cardsPath(user)}/${cardId}`))).val();
  return card ? { id: cardId, ...card } : null;
};

const cardFields = ({ bankName, cardName, statementDate, dueDate }) => ({
  bankName,
  cardName: String(cardName || "").trim(),
  statementDate: Number(statementDate),
  dueDate: Number(dueDate),
});

export const addCard = async (form) => {
  const user = await requireUser();
  const cardRef = push(ref(db, cardsPath(user)));
  await update(cardRef, { ...cardFields(form), createdAt: new Date().toISOString() });
  return cardRef.key;
};

export const updateCard = async (cardId, form) => {
  assertId(isCardId(cardId), "card");
  const user = await requireUser();
  await update(ref(db, `${cardsPath(user)}/${cardId}`), {
    ...cardFields(form),
    updatedAt: new Date().toISOString(),
  });
};

// Archive a closed card (hidden from the dashboard and the main cards list,
// bills kept) or bring it back.
export const setCardArchived = async (cardId, archived) => {
  assertId(isCardId(cardId), "card");
  const user = await requireUser();
  await update(ref(db, `${cardsPath(user)}/${cardId}`), {
    archived,
    archivedAt: archived ? new Date().toISOString() : null,
  });
};

// Save the bill of one cycle (key = due month, "YYYY-MM")
// Amounts are stored as numbers (older bills hold text; reads use Number()).
// An empty field is removed rather than saved as 0.
const billAmount = (value, label) => {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw new Error(`${label} must be a positive number.`);
  return roundMoney(n);
};

export const saveStatement = async (cardId, key, { totalDue, amountPaid, billPaid }) => {
  assertId(isCardId(cardId), "card");
  assertId(isMonthKey(key), "bill month");
  const user = await requireUser();
  await update(ref(db, `${cardsPath(user)}/${cardId}/statements/${key}`), {
    totalDue: billAmount(totalDue, "Total due"),
    amountPaid: billAmount(amountPaid, "Amount paid"),
    billPaid: Boolean(billPaid),
    updatedAt: new Date().toISOString(),
  });
};
