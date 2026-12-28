import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { publicRoutes, siteUrl } from "../../src/services/site.ts";
import { getContentDates } from "../content-dates.ts";

// IndexNow requires this public ownership key to be hosted at the site root.
const key = "4d9aa2a940cdcc161e197a5db8439939";
const keyLocation = `${siteUrl}/${key}.txt`;
const cacheFile = ".netlify/indexnow-submitted.json";

async function restoreSubmittedPages(cache) {
  try {
    if (await cache.restore(cacheFile)) {
      const previous = JSON.parse(await readFile(cacheFile, "utf8"));
      if (previous.key === key) return previous.pages ?? {};
    }
  } catch (error) {
    console.warn("IndexNow could not restore previous submissions:", error);
  }
  return {};
}

async function readPublishedFile(url) {
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  return response.ok ? (await response.text()).trim() : undefined;
}

async function confirmPublished(sitemap) {
  // A successful production deploy can still take a moment to reach the live URL.
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await wait(2_000);
    try {
      const [publishedSitemap, publishedKey] = await Promise.all([
        readPublishedFile(`${siteUrl}/sitemap.xml`),
        readPublishedFile(keyLocation),
      ]);
      if (publishedSitemap === sitemap.trim() && publishedKey === key) return true;
    } catch {
      // Retry while the published site becomes available.
    }
  }
  return false;
}

export async function onSuccess({ constants, utils }) {
  if (constants.IS_LOCAL || process.env.CONTEXT !== "production") return;

  try {
    const { pages } = getContentDates();
    const current = Object.fromEntries(
      publicRoutes.map((route) => [`${siteUrl}${route}`, pages[route] ?? null]),
    );
    const previous = await restoreSubmittedPages(utils.cache);
    const urlList = Object.keys(current).filter(
      (url) => !current[url] || current[url] !== previous[url],
    );

    if (!urlList.length) {
      console.log("IndexNow: no checklist content changes to submit.");
      return;
    }

    const sitemap = await readFile(join(constants.PUBLISH_DIR, "sitemap.xml"), "utf8");
    if (!(await confirmPublished(sitemap))) {
      console.warn("IndexNow: the new sitemap or key is not live yet. Will retry on the next deployment.");
      return;
    }

    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(siteUrl).host, key, keyLocation, urlList }),
      signal: AbortSignal.timeout(15_000),
    });

    if (response.status !== 200 && response.status !== 202) {
      console.warn(`IndexNow: submission returned HTTP ${response.status}. Will retry on the next deployment.`);
      return;
    }

    console.log(`IndexNow: submitted ${urlList.join(", ")} (HTTP ${response.status}).`);
    await mkdir(dirname(cacheFile), { recursive: true });
    await writeFile(cacheFile, JSON.stringify({ key, pages: current }));
    await utils.cache.save(cacheFile);
  } catch (error) {
    // Search notifications must never interfere with a successful deployment.
    console.warn("IndexNow: submission or cache update failed:", error);
  }
}
