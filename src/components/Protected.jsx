import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";
import LoadingSpinner from "./custom/LoadingSpinner";

// Trusts Firebase's own auth state instead of a token copied to localStorage,
// which goes stale when the session expires.
const Protected = () => {
  const [user, setUser] = useState(undefined); // undefined = still checking

  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u ?? null)), []);

  if (user === undefined) return <LoadingSpinner />;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
};

export default Protected;
