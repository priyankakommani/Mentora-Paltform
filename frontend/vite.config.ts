import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/auth": "http://localhost:3000",
      "/students": "http://localhost:3000",
      "/lessons": "http://localhost:3000",
      "/bookings": "http://localhost:3000",
      "/sessions": "http://localhost:3000",
      "/llm": "http://localhost:3000",
    },
  },
});
