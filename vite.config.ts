import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" keeps asset paths relative, so the build works on any static host.
export default defineConfig({
  base: "./",
  plugins: [react()],
  // Three.js alone is ~900 kB; it's lazy-loaded on the landing page only.
  build: { chunkSizeWarningLimit: 1000 },
});
