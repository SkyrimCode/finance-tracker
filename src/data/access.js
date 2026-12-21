// Who may use the app.
//
//   admins/{uid}: true          set by hand in the Firebase console; admins
//                               always have access and can approve, decline
//                               or remove
//   settings/approver           { uid, email } set in the console: the admin
//                               every request is addressed to (shown to the
//                               requester, who can't change it)
//   allowedUids/{uid}: true     written by an admin on approval
//   accessRequests/{uid}        { email, name, message, status, requestedAt,
//                                 decidedAt, decidedBy }
//                               status: pending | approved | rejected | revoked
//
// Maker-checker: anyone signed in can ask (maker); only an admin can decide
// (checker). The database rules enforce this, not just the UI.
import { getDatabase, onValue, ref, set, update } from "firebase/database";
import app from "../firebase";

const db = getDatabase(app);

// Calls back with { loading, isAdmin, isApprover, allowed, approver, request }
// whenever any of them change, so approval lets the user in without a
// reload. A refused read counts as "no".
export function watchAccess(user, callback) {
  const state = { admin: undefined, allowed: undefined, request: undefined, approver: undefined };
  const emit = () => {
    const loading = Object.values(state).some((v) => v === undefined);
    callback({
      loading,
      isAdmin: state.admin === true,
      isApprover: Boolean(state.approver?.uid) && state.approver.uid === user.uid,
      allowed: state.admin === true || state.allowed === true,
      approver: state.approver || null,
      request: state.request || null,
    });
  };
  const listen = (path, key) =>
    onValue(
      ref(db, path),
      (snap) => {
        state[key] = snap.val() ?? null;
        emit();
      },
      () => {
        state[key] = null;
        emit();
      }
    );
  const stops = [
    listen(`admins/${user.uid}`, "admin"),
    listen(`allowedUids/${user.uid}`, "allowed"),
    listen(`accessRequests/${user.uid}`, "request"),
    listen("settings/approver", "approver"),
  ];
  return () => stops.forEach((stop) => stop());
}

export const requestAccess = (user, message) =>
  set(ref(db, `accessRequests/${user.uid}`), {
    email: user.email,
    name: user.displayName || "",
    message: String(message || "").trim().slice(0, 300),
    status: "pending",
    requestedAt: new Date().toISOString(),
  });

// ---- Admin --------------------------------------------------------------

// All requests as [{ uid, ...request }], newest first.
export function watchAccessRequests(callback, onError) {
  return onValue(
    ref(db, "accessRequests"),
    (snap) =>
      callback(
        Object.entries(snap.val() || {})
          .map(([uid, r]) => ({ uid, ...r }))
          .sort((a, b) => String(b.requestedAt).localeCompare(String(a.requestedAt)))
      ),
    onError
  );
}

// Both paths change together or not at all. Only admins may do this.
const decide = (uid, admin, status, allowed) =>
  update(ref(db), {
    [`allowedUids/${uid}`]: allowed ? true : null,
    [`accessRequests/${uid}/status`]: status,
    [`accessRequests/${uid}/decidedAt`]: new Date().toISOString(),
    [`accessRequests/${uid}/decidedBy`]: admin.email,
  });

export const approveRequest = (uid, admin) => decide(uid, admin, "approved", true);
export const rejectRequest = (uid, admin) => decide(uid, admin, "rejected", false);
export const revokeAccess = (uid, admin) => decide(uid, admin, "revoked", false);
