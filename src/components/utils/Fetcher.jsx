import app, { auth } from "../../firebase";
import { getDatabase, ref, get } from "firebase/database";
import { onAuthStateChanged } from "firebase/auth";
import { sumAmounts } from "../../utils/genericUtils";

const db = getDatabase(app);

export const userPath = (user) => `users/${user.email.replace(/\./g, "_")}`;

// Totals are recomputed from the item lists, so records saved while the
// investment total was broken (always 0) still show the right numbers.
const withTotals = (record) => ({
  ...record,
  cumulativeIncome: Array.isArray(record.income)
    ? sumAmounts(record.income)
    : Number(record.cumulativeIncome) || 0,
  cumulativeExpense: Array.isArray(record.expense)
    ? sumAmounts(record.expense)
    : Number(record.cumulativeExpense) || 0,
  cumulativeInvestment: Array.isArray(record.investment)
    ? sumAmounts(record.investment)
    : Number(record.cumulativeInvestment) || 0,
});

const toRows = (records) =>
  Object.keys(records || {})
    .filter((key) => key !== "accountHistory")
    .map((key) => withTotals({ id: key, ...records[key] }));

// Loads every month record once the user is known. Returns an unsubscribe
// function so callers can clean up the auth listener in useEffect.
export const fetchRowsData = (setRows, setIsLoading) => {
  return onAuthStateChanged(auth, async (user) => {
    try {
      if (user) {
        const snapshot = await get(ref(db, `${userPath(user)}/accounts`));
        setRows(snapshot.exists() ? toRows(snapshot.val()) : []);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  });
};

const requireUser = async () => {
  await auth.authStateReady();
  if (!auth.currentUser) throw new Error("You are not signed in.");
  return auth.currentUser;
};

// All month records (without accountHistory), keyed fetch for checks.
export const fetchAccountRows = async () => {
  const user = await requireUser();
  const snapshot = await get(ref(db, `${userPath(user)}/accounts`));
  return snapshot.exists() ? toRows(snapshot.val()) : [];
};

// A single month record by id, or null if it doesn't exist.
export const fetchAccountRecord = async (id) => {
  const user = await requireUser();
  const snapshot = await get(ref(db, `${userPath(user)}/accounts/${id}`));
  return snapshot.exists() ? withTotals({ id, ...snapshot.val() }) : null;
};
