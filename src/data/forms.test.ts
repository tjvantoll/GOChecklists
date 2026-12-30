// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import pokemonData from "./pokemon";
import { pokemonForms } from "./forms";
import DexModes from "../services/DexModes";
import PokemonService from "../services/pokemon";

const service = new PokemonService();

test("Every tracked form has a released species, stable ID and local artwork", () => {
  for (const [speciesId, forms] of Object.entries(pokemonForms)) {
    const id = Number(speciesId);
    const species = pokemonData.find((mon) => mon.id === id);
    expect(species).toBeDefined();
    expect(species!.available).not.toBe(false);
    expect(forms.length).toBeGreaterThan(1);
    expect(new Set(forms.map((form) => form.id)).size).toBe(forms.length);
    expect(forms.some((form) => form.shinyAvailable)).toBe(species!.shinyAvailable !== false);
    expect(forms.some((form) => form.luckyEligible)).toBe(species!.tradable !== false);
    expect(forms.some((form) => form.shadowAvailable)).toBe(species!.shadow === true);

    for (const mode of [DexModes.DEX, DexModes.SHINY, DexModes.LUCKY, DexModes.SHADOW]) {
      for (const form of service.getForms(id, mode)) {
        const path = new URL(`../../public${service.getFormImagePath(form, mode)}`, import.meta.url);
        expect(existsSync(path)).toBe(true);
        expect(readFileSync(path).subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      }
    }
  }
});

test("Only historically released forms are included in each checklist", () => {
  const ids = (species: number, mode: string) => service.getForms(species, mode).map((form) => form.id);
  expect(ids(479, DexModes.DEX)).toEqual(["normal", "wash", "heat", "frost", "fan", "mow"]);
  expect(ids(479, DexModes.SHINY)).toEqual(["normal", "wash"]);
  expect(ids(263, DexModes.SHADOW)).toEqual(["galar"]);
  expect(ids(215, DexModes.SHADOW)).toEqual(["johto", "hisui"]);
  expect(ids(570, DexModes.SHINY)).toEqual(["unova"]);
  expect(ids(386, DexModes.LUCKY)).toEqual([]);
  expect(ids(646, DexModes.LUCKY)).toEqual(["normal", "black", "white"]);
  expect(ids(774, DexModes.DEX)).toEqual(["red", "yellow", "green", "blue"]);
  expect(ids(774, DexModes.SHINY)).toEqual([]);
  expect(ids(327, DexModes.DEX)).toHaveLength(9);
  expect(ids(666, DexModes.DEX)).toHaveLength(18);
  for (const mode of [DexModes.DEX, DexModes.SHINY, DexModes.LUCKY, DexModes.SHADOW]) {
    expect(ids(150, mode)).toEqual([]);
    expect(ids(664, mode)).toEqual([]);
    expect(ids(665, mode)).toEqual([]);
    expect(ids(744, mode)).toEqual([]);
  }
  expect(ids(745, DexModes.DEX)).toEqual(["midday", "midnight", "dusk"]);
  expect(ids(128, DexModes.DEX)).toHaveLength(4);
  expect(ids(718, DexModes.DEX)).toHaveLength(3);
  expect(ids(681, DexModes.DEX)).toHaveLength(0); // Only the Shield Forme is collectible.
});

test("Species cards show the available form when a checklist has only one eligible form", () => {
  const zigzagoon = pokemonData.find((mon) => mon.id === 263)!;
  const gimmighoul = pokemonData.find((mon) => mon.id === 999)!;
  expect(service.getImagePath(zigzagoon, DexModes.SHADOW)).toBe("/images/sprites/263-galar.png");
  expect(service.getImagePath(gimmighoul, DexModes.DEX)).toBe("/images/sprites/999-roaming.png");
  expect(existsSync(new URL(`../../public${service.getImagePath(gimmighoul, DexModes.SHINY)}`, import.meta.url))).toBe(true);
});
