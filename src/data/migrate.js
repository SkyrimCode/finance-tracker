// One-time upgrade of an account from the legacy email-keyed month records
// (users/{email_with_underscores}/accounts) to uid-keyed transactions
// (users/{uid}/transactions). The legacy node is only read, never changed.
import { getDatabase, ref, get, set, update } from "firebase/database";
import app from "../firebase";
import {
  compareTotals,
  convertLegacyUser,
  legacyTotals,
  totalsFromTransactions,
} from "./transactions.js";

export const MIGRATION_ID = "v1";

const db = getDatabase(app);
const legacyKeyOf = (user) => user.email?.replace(/\./g, "_");

// Resolves when the account is on the new model. Throws (without marking the
// migration done) if the copied data doesn't match the original.
export async function ensureMigrated(user) {
  const root = `users/${user.uid}`;
  const flagRef = ref(db, `${root}/migrations/${MIGRATION_ID}`);
  if ((await get(flagRef)).exists()) return;

  const legacyKey = legacyKeyOf(user);
  // The legacy nodes were deleted on 2026-12-04 and the rules now only allow
  // users/{uid}, so a refused read just means there is nothing to copy.
  let legacy = null;
  if (legacyKey) {
    try {
      legacy = (await get(ref(db, `users/${legacyKey}`))).val();
    } catch (error) {
      if (!/permission/i.test(error.message)) throw error;
    }
  }
  const now = new Date().toISOString();

  if (!legacy) {
    await set(flagRef, { at: now, fresh: true });
    return;
  }

  const { node, report } = convertLegacyUser(legacy, now);

  // Replaces these three children as a whole, so a retry after a failed
  // attempt starts clean instead of mixing old and new rows.
  await update(ref(db, root), {
    transactions: node.transactions,
    cards: node.cards,
    legacyHistory: node.legacyHistory,
  });

  // Verify what actually landed in the database against the original rows.
  const written = (await get(ref(db, `${root}/transactions`))).val() || {};
  const problems = compareTotals(legacyTotals(legacy), totalsFromTransactions(written));
  if (problems.length) {
    throw new Error(
      `Copied data doesn't match the original (${problems.length} differences, e.g. ${problems
        .slice(0, 3)
        .join("; ")}). Your original data is unchanged.`
    );
  }

  await set(flagRef, {
    at: now,
    from: `users/${legacyKey}`,
    months: report.months,
    transactions: report.transactions,
    duplicateMonths: report.duplicateMonths,
    droppedEmptyStatements: report.droppedEmptyStatements,
  });
}
