import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

// Backend target for the dev server.
// In Docker dev the backend is reachable over the compose network at http://backend:8080.
// When running `npm run dev` on the host directly, backend is on localhost:8080.
const BACKEND = process.env.VITE_DEV_BACKEND || "http://localhost:8080";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      "/api": {
        target: BACKEND,
        changeOrigin: true,
      },
    },
  },
});
