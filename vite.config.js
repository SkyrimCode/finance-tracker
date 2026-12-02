import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";

export default defineConfig({
  plugins: [react()],
  server: {
    headers: {
      // Lets the Firebase Google sign-in popup report back and close itself
      "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    },
  },
});
