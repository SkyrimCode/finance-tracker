import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { Alert, AlertTitle, Box, Button, Typography } from "@mui/material";
import { auth } from "../firebase";
import { FullScreenLoader } from "./ui/Loading";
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
      <Box sx={{ maxWidth: 520, mx: "auto", mt: 10, px: 2 }}>
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => {
                setState({ status: "checking", error: null });
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </Button>
          }
        >
          <AlertTitle>Couldn&apos;t upgrade your data</AlertTitle>
          <Typography variant="body2" sx={{ mb: 1 }}>
            {state.error}
          </Typography>
          <Typography variant="body2">Your original data has not been changed.</Typography>
        </Alert>
      </Box>
    );
  }
  return <FullScreenLoader />;
};

// Trusts Firebase's own auth state instead of a token copied to localStorage,
// which goes stale when the session expires.
const Protected = () => {
  const [user, setUser] = useState(undefined); // undefined = still checking

  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u ?? null)), []);

  if (user === undefined) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <MigrationGate key={user.uid} user={user}>
      <Outlet />
    </MigrationGate>
  );
};

export default Protected;
