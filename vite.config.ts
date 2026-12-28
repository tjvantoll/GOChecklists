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
        concurrency: 1,
        autoStaticPathsDiscovery: false,
        crawlLinks: false,
        autoSubfolderIndex: false,
      },
    }),
    viteReact(),
  ],
  // TanStack's build-time preview server connects over this loopback address.
  preview: { host: "127.0.0.1" },
  resolve: { tsconfigPaths: true },
});
