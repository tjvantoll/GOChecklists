import PokemonService from "./pokemon";
import type { Pokemon, Mon } from "./pokemon";
import DexModes from "./DexModes";
import SortModes from "./SortModes";

const pokemonService = new PokemonService();

test("Page filtering: Dex mode", () => {
  const mons = pokemonService.filter(
    [
      { id: 1, name: "Bulbasaur", available: false },
      { id: 2, name: "Ivysaur", available: true },
    ],
    DexModes.DEX,
  );

  expect(mons.length).toBe(1);
  expect(mons[0].id).toBe(2);
});

test("Page filtering: Shiny mode", () => {
  const mons = pokemonService.filter(
    [
      { id: 1, name: "Bulbasaur", shinyAvailable: false },
      { id: 2, name: "Ivysaur", shinyAvailable: true },
    ],
    DexModes.SHINY,
  );

  expect(mons.length).toBe(1);
  expect(mons[0].id).toBe(2);
});

test("Page filtering: Lucky mode", () => {
  const mons = pokemonService.filter(
    [
      { id: 1, name: "Bulbasaur", available: false, tradable: false },
      { id: 2, name: "Ivysaur", available: false, tradable: true },
      { id: 3, name: "Venusaur", available: true, tradable: false },
      { id: 4, name: "Charmander", available: true, tradable: true },
    ],
    DexModes.LUCKY,
  );

  expect(mons.length).toBe(1);
  expect(mons[0].id).toBe(4);
});

test("Page filtering: Shadow mode", () => {
  const mons = pokemonService.filter(
    [
      { id: 1, name: "Bulbasaur", shadow: true },
      { id: 2, name: "Ivysaur", shadow: false },
    ],
    DexModes.SHADOW,
  );

  expect(mons.length).toBe(1);
  expect(mons[0].id).toBe(1);
});

test("ID based sorting", () => {
  const mons = pokemonService.sort(
    [
      { id: 3, name: "Venusaur" } as Pokemon,
      { id: 1, name: "Bulbasaur" } as Pokemon,
      { id: 2, name: "Ivysaur" } as Pokemon,
    ],
    SortModes.ID,
  );

  expect((mons[0] as Pokemon).id).toBe(1);
  expect((mons[1] as Pokemon).id).toBe(2);
  expect((mons[2] as Pokemon).id).toBe(3);
});

test("Name based sorting", () => {
  const mons = pokemonService.sort(
    [
      { id: 4, name: "Charmander" } as Pokemon,
      { id: 15, name: "Beedrill" } as Pokemon,
      { id: 7, name: "Squirtle" } as Pokemon,
    ],
    SortModes.NAME,
  );

  expect((mons[0] as Pokemon).id).toBe(15);
  expect((mons[1] as Pokemon).id).toBe(4);
  expect((mons[2] as Pokemon).id).toBe(7);
});

test("Checked based sorting", () => {
  const mons = pokemonService.sort(
    [
      { id: 3, name: "Venusaur", owned: true } as Pokemon,
      { id: 1, name: "Bulbasaur", owned: true } as Pokemon,
      { id: 2, name: "Ivysaur", owned: false } as Pokemon,
    ],
    SortModes.CHECKED,
  );

  expect((mons[0] as Pokemon).id).toBe(2);
  expect((mons[1] as Pokemon).id).toBe(1);
});

test("Checked sorting can include missing forms using the current checklist's eligibility", () => {
  const mons: Pokemon[] = [
    { id: 1, name: "Bulbasaur", owned: true },
    { id: 19, name: "Rattata", owned: true, ownedFormIds: ["kanto"] },
    { id: 37, name: "Vulpix", owned: true },
    { id: 52, name: "Meowth", owned: true, ownedFormIds: ["kanto"] },
    { id: 77, name: "Ponyta", owned: false },
  ];
  const ids = (mode: string, includeForms: boolean) =>
    pokemonService.sort([...mons], SortModes.CHECKED, mode, includeForms).map((mon) => (mon as Pokemon).id);

  expect(ids(DexModes.DEX, false)).toEqual([77, 1, 19, 37, 52]);
  expect(ids(DexModes.DEX, true)).toEqual([19, 37, 52, 77, 1]);
  // Only Kanto Meowth is eligible in ShadowDex.
  mons[3].ownedFormIds = undefined;
  expect(ids(DexModes.SHADOW, true)).toEqual([19, 37, 77, 1, 52]);
  mons[1].ownedFormIds = ["kanto", "alola"];
  expect(ids(DexModes.DEX, true)).toEqual([37, 52, 77, 1, 19]);
  expect(pokemonService.sort([...mons], SortModes.ID, DexModes.DEX, true).map((mon) => (mon as Pokemon).id)).toEqual([1, 19, 37, 52, 77]);
});

test.each([
  [449, "Hippopotas", "female", 450, "Hippowdon"],
  [150, "Mewtwo", "armored", 143, "Snorlax"],
])("Previously recorded excluded forms for %s preserve species ownership without requiring form tracking", (id, name, formId, otherId, otherName) => {
  const species = [
    { id, name, shadow: true },
    { id: otherId, name: otherName, shadow: true },
  ];
  for (const mode of [DexModes.DEX, DexModes.SHINY, DexModes.LUCKY, DexModes.SHADOW]) {
    const mons = pokemonService.filter(species, mode, [`${id}:${formId}`]);
    expect(mons[0].owned).toBe(true);
    expect(mons[0].ownedFormIds).toBeUndefined();
    expect(pokemonService.getForms(id, mode)).toEqual([]);
    expect(pokemonService.sort(mons, SortModes.CHECKED, mode, true).map((mon) => (mon as Pokemon).id)).toEqual([otherId, id]);
  }
});

test("Unown checked sorting", () => {
  const unowns: Mon[] = [
    { name: "C", owned: true },
    { name: "A", owned: true },
    { name: "B", owned: false },
  ];
  const sorted = pokemonService.sort(unowns, SortModes.CHECKED);

  expect(sorted[0].name).toBe("B");
  expect(sorted[1].name).toBe("A");
});

test("Grouping logic", () => {
  const groupedMons = pokemonService.getGroupedMons([
    { id: 4, name: "Charmander" } as Pokemon,
    { id: 5, name: "Charmeleon" } as Pokemon,
    { id: 6, name: "Charizard" } as Pokemon,
    { id: 1, name: "Bulbasaur" } as Pokemon,
    { id: 2, name: "Ivysaur" } as Pokemon,
    { id: 3, name: "Venusaur" } as Pokemon,
  ]);

  expect(groupedMons[0].map((m) => (m as Pokemon).id)).toEqual([1, 2, 3]);
  expect(groupedMons[1].map((m) => (m as Pokemon).id)).toEqual([4, 5, 6]);
});

test("Legacy Unown data migrates once and is included in new backups", () => {
  localStorage.setItem("dex", JSON.stringify([1, 201, "201:a"]));
  localStorage.setItem("unown", JSON.stringify(["A", "!", "?"]));
  try {
    const unown = pokemonService.getMons(DexModes.DEX).find((mon) => mon.name === "Unown") as Pokemon;
    expect(unown.owned).toBe(true);
    expect(unown.ownedFormIds).toEqual(["a", "exclamation", "question"]);
    expect(localStorage.getItem("unown")).toBeNull();
    expect(JSON.parse(pokemonService.exportAllData()).dex).toEqual([1, 201, "201:a", "201:exclamation", "201:question"]);
    expect(pokemonService.importAllData(JSON.stringify({ unown: ["B"] }))).toBe(true);
    expect(pokemonService.read(DexModes.DEX)).toEqual([1, 201, "201:b"]);
    expect(pokemonService.importAllData(JSON.stringify({ dex: [4], unown: ["Z"] }))).toBe(true);
    expect(pokemonService.read(DexModes.DEX)).toEqual([4, 201, "201:z"]);
  } finally {
    localStorage.clear();
  }
});
