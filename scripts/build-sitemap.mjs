import { access, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { publicRoutes, siteUrl } from "../src/services/site.ts";

const output = resolve("dist/client");

// Verify that every advertised URL has a prerendered page.
await Promise.all(publicRoutes.map((route) => {
  const filename = route === "/" ? "index.html" : `${route.slice(1)}.html`;
  return access(join(output, filename));
}));

const entries = publicRoutes.map((route) => `  <url><loc>${siteUrl}${route}</loc></url>`);
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...entries,
  '</urlset>',
  '',
].join("\n");

await writeFile(join(output, "sitemap.xml"), sitemap);
console.log(`Generated sitemap with ${publicRoutes.length} public URLs.`);
