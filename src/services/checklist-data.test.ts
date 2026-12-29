import pokemonData from "../data/pokemon";
import { pokemonForms } from "../data/forms";
import { getChecklistData } from "./checklist-data";
import DexModes from "./DexModes";
import PokemonService from "./pokemon";

const service = new PokemonService();
const modes = [
  ["dex", DexModes.DEX, "released"],
  ["shiny", DexModes.SHINY, "shinyReleased"],
  ["lucky", DexModes.LUCKY, "luckyEligible"],
  ["shadow", DexModes.SHADOW, "shadowReleased"],
] as const;

test.each(modes)("The public dataset matches the %s checklist", (key, mode, field) => {
  const storageKey = DexModes.getSaveKey(mode);
  localStorage.setItem(storageKey, "invalid collection data");
  try {
    const dataset = getChecklistData({ pages: {} });
    const mons = service.getMons(mode, []);
    const exported = dataset.pokemon.filter((pokemon) => pokemon[field]);
    expect(dataset.checklists[key].total).toBe(mons.length);
    expect(exported.map(({ id, name }) => ({ id, name }))).toEqual(
      mons.map((mon) => ({ id: "id" in mon ? mon.id : undefined, name: mon.name })),
    );
    expect(dataset.forms.filter((form) => form[field]).map((form) => `${form.speciesId}:${form.id}`)).toEqual(
      mons.flatMap((mon) => "id" in mon ? service.getForms(mon.id, mode).map((form) => `${mon.id}:${form.id}`) : []),
    );
  } finally {
    localStorage.removeItem(storageKey);
  }
});

test("The export covers the source species and Unown forms without personal collection state", () => {
  const dataset = getChecklistData({ pages: {} });
  expect(dataset.pokemon.map(({ id, name }) => ({ id, name }))).toEqual(
    pokemonData.map(({ id, name }) => ({ id, name })),
  );
  expect(new Set(dataset.pokemon.map(({ id }) => id)).size).toBe(dataset.pokemon.length);
  expect(dataset.pokemon.every((pokemon) => !("owned" in pokemon))).toBe(true);
  expect(dataset.forms).toHaveLength(Object.values(pokemonForms).flat().length);
  expect(dataset.forms.every((form) => !("owned" in form))).toBe(true);
  expect(dataset.checklists.unown.forms).toEqual(
    service.getMons(DexModes.UNOWN, []).map((mon) => mon.name),
  );
  expect(dataset.checklists.unown.total).toBe(dataset.checklists.unown.forms.length);
});

test("The export preserves source and page dates and omits unknown dates", () => {
  const dataModified = "2026-01-01T10:00:00-05:00";
  const formsDataModified = "2026-01-01T11:00:00-05:00";
  const unownDataModified = "2025-12-31T10:00:00-05:00";
  const pageModified = "2026-01-02T10:00:00-05:00";
  const dataset = JSON.parse(JSON.stringify(getChecklistData({
    dataModified,
    formsDataModified,
    unownDataModified,
    pages: { "/dex": pageModified },
  })));
  expect(dataset.sources.pokemon.dateModified).toBe(dataModified);
  expect(dataset.sources.forms.dateModified).toBe(formsDataModified);
  expect(dataset.sources.unown.dateModified).toBe(unownDataModified);
  expect(dataset.checklists.dex.dateModified).toBe(pageModified);
  expect(dataset.checklists.unown).not.toHaveProperty("dateModified");
});

test("The public dataset includes its license and the creator and maintainer's public identity", () => {
  const { license, creator, maintainer } = getChecklistData({ pages: {} });
  expect(license).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
  expect(creator).toEqual({
    id: "https://www.tjvantoll.com/#person",
    name: "TJ VanToll",
    url: "https://www.tjvantoll.com/",
    sameAs: ["https://github.com/tjvantoll"],
  });
  expect(maintainer).toEqual(creator);
});
