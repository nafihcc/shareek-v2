import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  base: process.env["BASE_PATH"] || "/",
  define: { "import.meta.env.VITE_STATIC_SPA": JSON.stringify("1") },
  plugins: [react(), tailwindcss(), tsconfigPaths({ projects: ["./tsconfig.json"] })],
  build: {
    outDir: "dist-gh",
    rollupOptions: {
      input: { index: fileURLToPath(new URL("./gh-index.html", import.meta.url)) },
    },
  },
});
