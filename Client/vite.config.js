import process from "node:process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The client always calls the API on its own origin (/api/v1). In development Vite forwards those
// calls to the local API, just as Vercel does in production (vercel.json), so the session cookie is
// same-origin in both.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": { target: process.env.VITE_DEV_API_TARGET || "http://localhost:5000", changeOrigin: false },
    },
  },
});
