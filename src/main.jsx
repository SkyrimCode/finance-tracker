import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import { ToastProvider } from "./context/ToastContext.jsx";
import { ColorModeProvider } from "./theme.jsx";

// Older versions copied the signed-in user, refresh token included, into
// localStorage. Remove any copy left in this browser.
try {
  localStorage.removeItem("user");
} catch {
  // storage unavailable (private mode); nothing to clean
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <ColorModeProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </ColorModeProvider>
    </BrowserRouter>
  </StrictMode>
);
