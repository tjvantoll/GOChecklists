// @vitest-environment node
import { readFile, writeFile } from "node:fs/promises";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { publicRoutes, siteUrl } from "../../src/services/site.ts";
import { getContentDates } from "../content-dates.ts";
import { onSuccess } from "./index.js";

vi.mock("node:fs/promises", () => ({
  mkdir: vi.fn(),
  readFile: vi.fn(),
  writeFile: vi.fn(),
}));
vi.mock("node:timers/promises", () => ({ setTimeout: vi.fn() }));
vi.mock("../content-dates.ts", () => ({ getContentDates: vi.fn() }));

const key = "4d9aa2a940cdcc161e197a5db8439939";
const sitemap = "<urlset>published checklist sitemap</urlset>";
const date = "2026-12-28T10:00:00-05:00";
const dates = Object.fromEntries(publicRoutes.map((route) => [route, date]));
const submitted = Object.fromEntries(
  publicRoutes.map((route) => [`${siteUrl}${route}`, date]),
);
const endpoint = "https://api.indexnow.org/indexnow";

const cache = { restore: vi.fn(), save: vi.fn() };
const options = {
  constants: { IS_LOCAL: false, PUBLISH_DIR: "dist/client" },
  utils: { cache },
};
const fetchMock = vi.fn();

function mockPublishedSite(status = 200, liveSitemap = sitemap) {
  fetchMock.mockImplementation(async (url) => {
    if (url === `${siteUrl}/sitemap.xml`) return new Response(liveSitemap);
    if (url === `${siteUrl}/${key}.txt`) return new Response(key);
    if (url === endpoint) return new Response(null, { status });
    throw new Error(`Unexpected URL: ${url}`);
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("CONTEXT", "production");
  vi.stubGlobal("fetch", fetchMock);
  getContentDates.mockReturnValue({ pages: dates });
  cache.restore.mockResolvedValue(false);
  readFile.mockImplementation(async (path) =>
    path.endsWith("sitemap.xml") ? sitemap : JSON.stringify({ key, pages: submitted }),
  );
  mockPublishedSite();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("submits every public route on its first published production deployment", async () => {
  mockPublishedSite(202);
  await onSuccess(options);
  const [, request] = fetchMock.mock.calls.find(([url]) => url === endpoint);
  expect(JSON.parse(request.body)).toEqual({
    host: new URL(siteUrl).host,
    key,
    keyLocation: `${siteUrl}/${key}.txt`,
    urlList: Object.keys(submitted),
  });
  expect(cache.save).toHaveBeenCalledOnce();
  expect(JSON.parse(writeFile.mock.calls[0][1]).pages).toEqual(submitted);
});

test("only submits pages that have changed since the last accepted notification", async () => {
  cache.restore.mockResolvedValue(true);
  getContentDates.mockReturnValue({ pages: { ...dates, "/shiny": "2026-12-29T10:00:00-05:00" } });
  await onSuccess(options);
  const [, request] = fetchMock.mock.calls.find(([url]) => url === endpoint);
  expect(JSON.parse(request.body).urlList).toEqual([`${siteUrl}/shiny`]);
});

test("skips unchanged deployments, previews, and local builds", async () => {
  cache.restore.mockResolvedValue(true);
  await onSuccess(options);
  vi.stubEnv("CONTEXT", "deploy-preview");
  await onSuccess(options);
  vi.stubEnv("CONTEXT", "production");
  await onSuccess({ ...options, constants: { ...options.constants, IS_LOCAL: true } });
  expect(fetchMock).not.toHaveBeenCalled();
  expect(cache.restore).toHaveBeenCalledOnce();
});

test("leaves unsuccessful notifications eligible for retry", async () => {
  mockPublishedSite(429);
  await onSuccess(options);
  expect(cache.save).not.toHaveBeenCalled();
  expect(writeFile).not.toHaveBeenCalled();
});

test("does not notify search engines before the new sitemap is live", async () => {
  mockPublishedSite(200, "old sitemap");
  await onSuccess(options);
  expect(fetchMock.mock.calls.some(([url]) => url === endpoint)).toBe(false);
  expect(cache.save).not.toHaveBeenCalled();
});
