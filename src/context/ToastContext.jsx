import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { Snackbar, Alert, Slide } from "@mui/material";

// Rises from the bottom edge
const SlideUp = (props) => <Slide {...props} direction="up" />;

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Stable references: pages list showToast in effect dependencies, so a new
  // function on every render would re-run their data loading.
  const showToast = useCallback((message, severity = "success") => {
    setToast({ open: true, message, severity });
  }, []);

  // Only close: keep message and severity so the exit animation doesn't
  // flash an empty green alert.
  const hideToast = (_event, reason) => {
    if (reason === "clickaway") return;
    setToast((t) => ({ ...t, open: false }));
  };

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Toast Component */}
      <Snackbar
        open={toast.open}
        autoHideDuration={3000}
        onClose={hideToast}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        slots={{ transition: SlideUp }}
        // On phones, sit clear of the bottom navigation bar (56px + safe area)
        sx={{ bottom: { xs: "calc(56px + 16px + env(safe-area-inset-bottom))", md: 24 } }}
      >
        <Alert
          onClose={hideToast}
          severity={toast.severity}
          variant="filled"
          sx={{ boxShadow: "0 8px 24px -8px rgba(0,0,0,0.35)", alignItems: "center" }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
