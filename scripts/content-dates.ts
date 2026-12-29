import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { publicRoutes } from "../src/services/site.ts";
import type { ContentDates } from "../src/services/site.ts";

const dataPath = "src/data/pokemon.ts";
const formsDataPath = "src/data/forms.ts";

// Only source files that contribute to the public content or its metadata
// should influence page freshness. The legacy Unown source is retained for API consumers.
const sharedContent = [
  "src/routes/__root.tsx",
  "src/components/Header.tsx",
  "src/services/DexModes.ts",
  "src/services/pokemon.ts",
  "src/services/seo.ts",
  "src/services/site.ts",
  "scripts/content-dates.ts",
];

export function getContentDates(cwd = process.cwd()): ContentDates {
  const dates: ContentDates = { pages: {} };

  function git(...args: string[]): string | undefined {
    try {
      return execFileSync("git", args, {
        cwd,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" },
      }).trim();
    } catch {
      return undefined;
    }
  }

  const shallow = git("rev-parse", "--is-shallow-repository");
  if (shallow === undefined) return dates;

  const shallowCommits = new Set<string>();
  if (shallow === "true") {
    const shallowFile = git(
      "rev-parse",
      "--path-format=absolute",
      "--git-path",
      "shallow",
    );
    if (!shallowFile) return dates;
    try {
      for (const commit of readFileSync(shallowFile, "utf8")
        .trim()
        .split(/\s+/)) {
        shallowCommits.add(commit);
      }
    } catch {
      return dates;
    }
  }

  function latestDate(paths: string[]): string | undefined {
    if (git("status", "--porcelain", "--", ...paths) !== "") return undefined;

    const result = git(
      "log",
      "-1",
      "--no-renames",
      "--format=%H%x09%cI",
      "--",
      ...paths,
    );
    if (!result) return undefined;
    const [commit, date] = result.split("\t");
    // A shallow boundary can make an unchanged file appear newly added.
    if (shallowCommits.has(commit)) return undefined;
    const timestamp = Date.parse(date);
    return Number.isFinite(timestamp) && timestamp <= Date.now()
      ? date
      : undefined;
  }

  dates.dataModified = latestDate([dataPath]);
  dates.formsDataModified = latestDate([formsDataPath]);
  dates.unownDataModified = latestDate(["src/services/pokemon.ts"]);
  for (const route of publicRoutes) {
    const pageContent =
      route === "/"
        ? ["src/routes/index.tsx", "src/components/Home.tsx", "src/services/home-faq.ts"]
        : [
            `src/routes${route}.tsx`,
            "src/components/Dex.tsx",
            "src/components/Progressbar.tsx",
          ];
    dates.pages[route] = latestDate([
      ...sharedContent,
      ...pageContent,
      dataPath,
      formsDataPath,
    ]);
  }
  return dates;
}
