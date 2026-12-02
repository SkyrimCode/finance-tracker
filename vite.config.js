import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    headers: {
      // Lets the Firebase Google sign-in popup report back and close itself
      "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    },
  },
});
