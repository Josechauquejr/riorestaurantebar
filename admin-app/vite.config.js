import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// O admin é servido em /admin; o build vai para dist/admin (o resto do site é copiado para dist/ por scripts/build.mjs)
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  base: "/admin/",
  plugins: [react()],
  build: { outDir: fileURLToPath(new URL("../dist/admin", import.meta.url)), emptyOutDir: true },
});
