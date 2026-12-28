import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";

const output = resolve("dist/client");
const toAssetPath = (file) => `/${relative(output, file).split(sep).join("/")}`;

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map((entry) => {
    const path = join(directory, entry.name);
    if (entry.name.startsWith(".")) return [];
    return entry.isDirectory() ? listFiles(path) : [path];
  }));
  return files.flat();
}

async function hashFiles(files, extra = "") {
  const hash = createHash("sha256").update(extra);
  for (const file of [...files].sort()) {
    hash.update(toAssetPath(file));
    hash.update(await readFile(file));
  }
  return hash.digest("hex").slice(0, 16);
}

// The demo and checklist cards use these sprites even on a first visit.
const homeSprites = [
  "images/sprites/1.png",
  "images/sprites/4.png",
  "images/sprites/7.png",
  "images/sprites/25.png",
  "images/sprites/94.png",
  "images/sprites/133.png",
  "images/sprites/147.png",
  "images/sprites/201-a.png",
  "images/sprites/448.png",
  "images/shiny-sprites/130.png",
];
const uiImages = (await readdir(join(output, "images"), { withFileTypes: true }))
  .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
  .map((entry) => join(output, "images", entry.name));
const manifestFile = join(output, "manifest.json");
const manifest = JSON.parse(await readFile(manifestFile, "utf8"));
const installImages = [...manifest.icons, ...manifest.screenshots]
  .map((image) => join(output, image.src));
const pageFiles = new Map([manifest.start_url, ...manifest.shortcuts.map((shortcut) => shortcut.url)]
  .map((route) => [join(output, route === "/" ? "index.html" : `${route.slice(1)}.html`), route]));

const coreFiles = [...new Set([
  ...["_shell.html", ...homeSprites].map((file) => join(output, file)),
  ...pageFiles.keys(),
  manifestFile,
  ...installImages,
  ...await listFiles(join(output, "assets")),
  ...await listFiles(join(output, "images/icons")),
  ...await listFiles(join(output, "fonts")),
  ...uiImages,
])];

// Keep visited sprites across checklist releases unless the image files change.
const spriteFiles = [
  ...await listFiles(join(output, "images/sprites")),
  ...await listFiles(join(output, "images/shiny-sprites")),
];
const spriteVersion = await hashFiles(spriteFiles);
const template = await readFile(new URL("../src/service-worker.js", import.meta.url), "utf8");
const buildVersion = await hashFiles(coreFiles, template + spriteVersion);
const precacheUrls = [...new Set(coreFiles.map((file) => pageFiles.get(file) ?? toAssetPath(file)))].sort();

const serviceWorker = template
  .replace("__BUILD_VERSION__", buildVersion)
  .replace("__SPRITE_VERSION__", spriteVersion)
  .replace("__PRECACHE_URLS__", JSON.stringify(precacheUrls));

await writeFile(join(output, "service-worker.js"), serviceWorker);
console.log(`Generated service worker with ${precacheUrls.length} offline assets.`);
