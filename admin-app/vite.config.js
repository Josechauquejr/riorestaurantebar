import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath } from "node:url";

// O admin é servido em /admin; o build vai para dist/admin (o resto do site é copiado para dist/ por scripts/build.mjs)
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  base: "/admin/",
  plugins: [
    react(),
    // App instalável (PWA): manifest + service worker com cache
    VitePWA({
      registerType: "prompt",          // a app avisa quando há versão nova; a pessoa escolhe quando atualizar
      injectRegister: false,           // o registo é feito em src/pwa.js
      includeAssets: ["icons/apple-touch-icon.png", "rio-logo.png"],
      manifest: {
        id: "/admin/",
        name: "Rio · Menu da equipa",
        short_name: "Rio Menu",
        description: "Menu do Rio Restaurante & Bar para a equipa: consultar pratos e preços e marcar o que está esgotado.",
        lang: "pt-PT",
        start_url: "/admin/",
        scope: "/admin/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#000000",
        theme_color: "#000000",
        categories: ["business", "food"],
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        shortcuts: [
          { name: "Esgotados", short_name: "Esgotados", url: "/admin/#/esgotados", icons: [{ src: "icons/icon-192.png", sizes: "192x192" }] },
          { name: "Histórico", short_name: "Histórico", url: "/admin/#/historico", icons: [{ src: "icons/icon-192.png", sizes: "192x192" }] },
        ],
      },
      workbox: {
        // Ficheiros da app guardados no aparelho na instalação: abre logo, mesmo sem rede
        globPatterns: ["**/*.{js,css,html,png,svg,ico,webmanifest}"],
        globIgnores: ["qr.html", "qr-app.svg"],   // o cartaz não precisa de ficar guardado no telemóvel
        navigateFallback: "/admin/index.html",
        navigateFallbackAllowlist: [/^\/admin/],
        navigateFallbackDenylist: [/\/qr(\.html)?$/],   // o cartaz abre sempre a página verdadeira
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          // Menu: tenta a rede primeiro (dados frescos); sem rede, usa a última cópia guardada
          {
            urlPattern: ({ url, request }) => url.pathname === "/api/menu" && !url.searchParams.has("m") && request.method === "GET",
            handler: "NetworkFirst",
            options: { cacheName: "rio-menu", networkTimeoutSeconds: 5, matchOptions: { ignoreSearch: true }, expiration: { maxEntries: 3 }, cacheableResponse: { statuses: [200] } },
          },
          {
            urlPattern: ({ url }) => url.pathname === "/menu.json",
            handler: "NetworkFirst",
            options: { cacheName: "rio-menu-json", networkTimeoutSeconds: 5, expiration: { maxEntries: 2 }, cacheableResponse: { statuses: [200] } },
          },
          // Letra Montserrat: guardada no aparelho
          {
            urlPattern: ({ url }) => url.origin === "https://fonts.googleapis.com",
            handler: "StaleWhileRevalidate",
            options: { cacheName: "fonts-css" },
          },
          {
            urlPattern: ({ url }) => url.origin === "https://fonts.gstatic.com",
            handler: "CacheFirst",
            options: { cacheName: "fonts", expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
  build: { outDir: fileURLToPath(new URL("../dist/admin", import.meta.url)), emptyOutDir: true },
});
