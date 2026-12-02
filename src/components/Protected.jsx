import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { Button } from "@mui/material";
import { auth } from "../firebase";
import LoadingSpinner from "./custom/LoadingSpinner";
import { ensureMigrated } from "../data/migrate";

// Holds the app until this account's data is on the transaction model.
const MigrationGate = ({ user, children }) => {
  const [state, setState] = useState({ status: "checking", error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    ensureMigrated(user)
      .then(() => active && setState({ status: "done", error: null }))
      .catch((error) => {
        console.error(error);
        if (active) setState({ status: "error", error: error.message });
      });
    return () => {
      active = false;
    };
  }, [user, attempt]);

  if (state.status === "done") return children;
  if (state.status === "error") {
    return (
      <div className="max-w-lg mx-auto mt-10 p-6 border border-red-200 bg-red-50 rounded-xl">
        <h2 className="font-bold text-lg text-red-800 mb-2">
          Couldn&apos;t upgrade your data
        </h2>
        <p className="text-sm text-red-900 mb-2">{state.error}</p>
        <p className="text-sm text-gray-700 mb-4">
          Your original data has not been changed.
        </p>
        <Button
          variant="contained"
          onClick={() => {
            setState({ status: "checking", error: null });
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </Button>
      </div>
    );
  }
  return <LoadingSpinner />;
};

// Trusts Firebase's own auth state instead of a token copied to localStorage,
// which goes stale when the session expires.
const Protected = () => {
  const [user, setUser] = useState(undefined); // undefined = still checking

  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u ?? null)), []);

  if (user === undefined) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <MigrationGate key={user.uid} user={user}>
      <Outlet />
    </MigrationGate>
  );
};

export default Protected;
