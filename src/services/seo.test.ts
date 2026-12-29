import DexModes from "./DexModes";
import PokemonService from "./pokemon";
import { getChecklistHead, getHomeHead } from "./seo";

const modes = [DexModes.DEX, DexModes.SHINY, DexModes.LUCKY, DexModes.UNOWN, DexModes.SHADOW];
const person = {
  "@type": "Person",
  "@id": "https://www.tjvantoll.com/#person",
  name: "TJ VanToll",
  url: "https://www.tjvantoll.com/",
  sameAs: ["https://github.com/tjvantoll"],
};
const personReference = { "@id": person["@id"] };

test.each(modes)("The %s metadata describes the complete public checklist", (mode) => {
  const mons = new PokemonService().getMons(mode, []);
  const storageKey = DexModes.getSaveKey(mode);
  localStorage.setItem(storageKey, "invalid collection data");
  try {
    const head = getChecklistHead(mode);
    const description = head.meta.find((tag) => tag.name === "description")?.content;
    const structuredData = JSON.parse(head.scripts[0].children);
    expect(description).toContain(String(mons.length));
    expect(head.links).toEqual([{ rel: "canonical", href: `https://gochecklists.app/${mode}` }]);
    expect(structuredData).toMatchObject({
      "@type": "CollectionPage",
      url: `https://gochecklists.app/${mode}`,
      description,
      publisher: person,
      isBasedOn: {
        "@type": "Dataset",
        license: "https://creativecommons.org/publicdomain/zero/1.0/",
        creator: personReference,
        maintainer: personReference,
        distribution: {
          "@type": "DataDownload",
          contentUrl: "https://gochecklists.app/data/checklists.json",
          encodingFormat: "application/json",
        },
      },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: mons.length,
        itemListElement: mons.map((mon) => mon.name),
      },
    });
  } finally {
    localStorage.removeItem(storageKey);
  }
});

test("The homepage identifies the same person as site publisher and app and dataset creator and maintainer", () => {
  const graph = JSON.parse(getHomeHead().scripts[0].children)["@graph"];
  expect(graph).toContainEqual(person);
  expect(graph).toContainEqual(expect.objectContaining({
    "@type": "WebSite",
    publisher: personReference,
  }));
  expect(graph).toContainEqual(expect.objectContaining({
    "@type": "WebApplication",
    creator: personReference,
    maintainer: personReference,
  }));
  const webPage = graph.find((entry: { "@type": string }) => entry["@type"] === "WebPage");
  expect(webPage).toMatchObject({
    publisher: personReference,
    isBasedOn: {
      license: "https://creativecommons.org/publicdomain/zero/1.0/",
      creator: personReference,
      maintainer: personReference,
    },
  });
});

test("Every page has a unique search title and matching social metadata", () => {
  const pages = [getHomeHead(), ...modes.map(getChecklistHead)];
  const titles = pages.map((head) => {
    const title = head.meta.find((tag) => tag.title)?.title;
    expect(title).toMatch(/^GOChecklists – /);
    expect(head.meta.find((tag) => tag.property === "og:title")?.content).toBe(title);
    expect(head.meta.find((tag) => tag.name === "twitter:title")?.content).toBe(title);
    expect(head.meta.find((tag) => tag.property === "og:url")?.content).toBe(head.links[0].href);
    return title;
  });
  expect(new Set(titles).size).toBe(pages.length);
  expect(titles).toEqual([
    "GOChecklists – Free Checklists for Pokémon GO",
    "GOChecklists – Pokémon GO Pokédex",
    "GOChecklists – Pokémon GO Shiny Checklist",
    "GOChecklists – Pokémon GO Lucky Checklist",
    "GOChecklists – Pokémon GO Unown Checklist & Tracker",
    "GOChecklists – Pokémon GO Shadow Checklist",
  ]);
});

test("Page modification dates and the availability dataset's modification date are distinct", () => {
  const dataModified = "2026-01-01T10:00:00-05:00";
  const pageModified = "2026-01-02T10:00:00-05:00";
  const unownDataModified = "2025-12-31T10:00:00-05:00";
  vi.stubGlobal("__CONTENT_DATES__", {
    dataModified,
    unownDataModified,
    pages: {
      "/": pageModified,
      "/shiny": pageModified,
      "/unown": pageModified,
    },
  });
  try {
    const home = JSON.parse(getHomeHead().scripts[0].children)["@graph"];
    const homePage = home.find(
      (entry: { "@type": string }) => entry["@type"] === "WebPage",
    );
    const shiny = JSON.parse(
      getChecklistHead(DexModes.SHINY).scripts[0].children,
    );
    const unown = JSON.parse(
      getChecklistHead(DexModes.UNOWN).scripts[0].children,
    );
    expect(homePage).toMatchObject({
      dateModified: pageModified,
      isBasedOn: {
        dateModified: dataModified,
        distribution: { contentUrl: "https://gochecklists.app/data/checklists.json" },
      },
    });
    expect(shiny).toMatchObject({
      dateModified: pageModified,
      isBasedOn: { dateModified: dataModified },
    });
    expect(unown).toMatchObject({
      dateModified: pageModified,
      isBasedOn: {
        dateModified: unownDataModified,
        url: "https://github.com/tjvantoll/GOChecklists/blob/main/src/services/pokemon.ts",
      },
    });
  } finally {
    vi.unstubAllGlobals();
  }
});

test("Structured data omits unavailable modification dates", () => {
  vi.stubGlobal("__CONTENT_DATES__", { pages: {} });
  try {
    const shiny = JSON.parse(
      getChecklistHead(DexModes.SHINY).scripts[0].children,
    );
    expect(shiny).not.toHaveProperty("dateModified");
    expect(shiny.isBasedOn).not.toHaveProperty("dateModified");
    expect(shiny.isBasedOn.distribution.contentUrl).toBe("https://gochecklists.app/data/checklists.json");
  } finally {
    vi.unstubAllGlobals();
  }
});
