import netlify from "@netlify/vite-plugin-tanstack-start";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    netlify(),
    tanstackStart({
      spa: { enabled: true, maskPath: "/pwa-shell" },
      pages: ["/", "/dex", "/shiny", "/lucky", "/unown", "/shadow"].map((path) => ({ path })),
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
