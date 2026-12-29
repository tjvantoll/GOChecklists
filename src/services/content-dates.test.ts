// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { getContentDates } from "../../scripts/content-dates";

test("Content dates follow meaningful commits and omit unverifiable history", () => {
  const directory = mkdtempSync(join(tmpdir(), "gochecklists-content-dates-"));
  const repo = join(directory, "repo");
  mkdirSync(repo);

  function git(...args: string[]) {
    return execFileSync("git", args, { cwd: repo, stdio: "pipe" });
  }

  function write(path: string, contents: string) {
    const file = join(repo, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, contents);
  }

  function commit(date: string) {
    git("add", ".");
    execFileSync(
      "git",
      [
        "-c",
        "user.name=GOChecklists Test",
        "-c",
        "user.email=test@example.com",
        "-c",
        "commit.gpgsign=false",
        "-c",
        "core.hooksPath=/dev/null",
        "commit",
        "-m",
        "Test content update",
      ],
      {
        cwd: repo,
        stdio: "pipe",
        env: {
          ...process.env,
          GIT_AUTHOR_DATE: date,
          GIT_COMMITTER_DATE: date,
        },
      },
    );
  }

  const first = "2025-01-01T10:00:00-05:00";
  const metadata = "2025-01-02T10:00:00-05:00";
  const data = "2025-01-04T10:00:00-05:00";

  try {
    expect(getContentDates(repo)).toEqual({ pages: {} });
    git("init", "--initial-branch=main");
    write("src/data/pokemon.ts", "first dataset");
    write("src/services/pokemon.ts", "checklist filters");
    write("src/services/seo.ts", "first metadata");
    commit(first);

    write("src/services/seo.ts", "updated metadata");
    commit(metadata);
    write("README.md", "documentation only");
    commit("2025-01-03T10:00:00-05:00");
    expect(getContentDates(repo).dataModified).toBe(first);
    expect(getContentDates(repo).unownDataModified).toBe(first);
    expect(getContentDates(repo).pages["/shiny"]).toBe(metadata);

    write("src/data/pokemon.ts", "updated dataset");
    commit(data);
    const dates = getContentDates(repo);
    expect(dates.dataModified).toBe(data);
    expect(dates.unownDataModified).toBe(first);
    expect(dates.pages["/"]).toBe(data);
    expect(dates.pages["/shiny"]).toBe(data);
    expect(dates.pages["/unown"]).toBeUndefined();

    write("src/data/pokemon.ts", "uncommitted dataset");
    expect(getContentDates(repo).dataModified).toBeUndefined();
    expect(getContentDates(repo).pages["/shiny"]).toBeUndefined();
    expect(getContentDates(repo).pages["/unown"]).toBeUndefined();

    const shallow = join(directory, "shallow");
    git("clone", "--no-local", "--depth=1", repo, shallow);
    expect(getContentDates(shallow).dataModified).toBeUndefined();
    expect(getContentDates(shallow).pages["/shiny"]).toBeUndefined();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
