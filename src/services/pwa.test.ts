// @vitest-environment node
import { readFileSync } from "node:fs";

interface ManifestImage {
  src: string;
  sizes: string;
  purpose?: string;
  form_factor?: string;
}

const publicDirectory = new URL("../../public/", import.meta.url);
const manifest = JSON.parse(
  readFileSync(new URL("manifest.json", publicDirectory), "utf8"),
) as {
  id: string;
  start_url: string;
  scope: string;
  display: string;
  icons: ManifestImage[];
  screenshots: ManifestImage[];
  shortcuts: { name: string; url: string }[];
};

test("The PWA keeps a stable identity and direct checklist shortcuts", () => {
  expect(manifest.id).toBe("/");
  expect(manifest.start_url).toBe("/");
  expect(manifest.scope).toBe("/");
  expect(manifest.display).toBe("standalone");
  expect(manifest.shortcuts.map((shortcut) => shortcut.url)).toEqual([
    "/dex", "/shiny", "/lucky", "/unown", "/shadow",
  ]);
});

test("Install icons and screenshots match their declared PNG dimensions", () => {
  for (const image of [...manifest.icons, ...manifest.screenshots]) {
    const file = readFileSync(new URL(image.src.slice(1), publicDirectory));
    expect(file.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect(`${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`).toBe(image.sizes);
  }

  for (const size of ["192x192", "512x512"]) {
    const icon = manifest.icons.find((entry) => entry.sizes === size);
    expect(icon?.purpose?.split(" ")).toContain("maskable");
  }
  expect(manifest.screenshots.map((image) => image.form_factor)).toEqual(["wide", "narrow"]);
});
