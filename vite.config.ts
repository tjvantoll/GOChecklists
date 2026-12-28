import netlify from "@netlify/vite-plugin-tanstack-start";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { publicRoutes } from "./src/services/site.ts";
import { getContentDates } from "./scripts/content-dates.ts";

export default defineConfig({
  define: {
    __CONTENT_DATES__: JSON.stringify(getContentDates()),
  },
  plugins: [
    netlify(),
    tanstackStart({
      spa: { enabled: true, maskPath: "/pwa-shell" },
      pages: publicRoutes.map((path) => ({ path })),
      prerender: {
        enabled: true,
        autoStaticPathsDiscovery: false,
        crawlLinks: false,
        autoSubfolderIndex: false,
      },
    }),
    viteReact(),
  ],
  resolve: { tsconfigPaths: true },
});
