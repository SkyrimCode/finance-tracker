import { createContext, useContext } from "react";

// { user, isAdmin, isApprover, approver } for the signed-in, allowed user
// (set in Protected.jsx). approver is { uid, email } from settings/approver.
export const AccessContext = createContext({ user: null, isAdmin: false, isApprover: false, approver: null });

export const useAccess = () => useContext(AccessContext);
