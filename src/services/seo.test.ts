import DexModes from "./DexModes";
import PokemonService from "./pokemon";
import { getChecklistHead, getHomeHead } from "./seo";

const modes = [DexModes.DEX, DexModes.SHINY, DexModes.LUCKY, DexModes.UNOWN, DexModes.SHADOW];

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

test("Every page has a unique search title and matching social metadata", () => {
  const pages = [getHomeHead(), ...modes.map(getChecklistHead)];
  const titles = pages.map((head) => {
    const title = head.meta.find((tag) => tag.title)?.title;
    expect(title).toBeTruthy();
    expect(head.meta.find((tag) => tag.property === "og:title")?.content).toBe(title);
    expect(head.meta.find((tag) => tag.property === "og:url")?.content).toBe(head.links[0].href);
    return title;
  });
  expect(new Set(titles).size).toBe(pages.length);
});
