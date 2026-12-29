import pokemonData from "../data/pokemon.ts";
import { pokemonForms } from "../data/forms.ts";
import DexModes from "./DexModes.ts";
import PokemonService from "./pokemon.ts";
import {
  checklistDataLicense,
  checklistDataUrl,
  formsDataSourceUrl,
  pokemonDataSourceUrl,
  projectCreator,
  siteUrl,
  unownDataSourceUrl,
} from "./site.ts";
import type { ContentDates } from "./site.ts";

export function getChecklistData(dates: ContentDates) {
  const service = new PokemonService();

  function pokemonIds(mode: string) {
    return new Set(service.getMons(mode, []).flatMap((mon) =>
      "id" in mon ? [mon.id] : [],
    ));
  }

  const released = pokemonIds(DexModes.DEX);
  const shinyReleased = pokemonIds(DexModes.SHINY);
  const luckyEligible = pokemonIds(DexModes.LUCKY);
  const shadowReleased = pokemonIds(DexModes.SHADOW);
  const unownForms = service.getMons(DexModes.UNOWN, []).map((mon) => mon.name);

  function checklist(mode: string, total: number) {
    return {
      name: DexModes.getPageTitle(mode),
      url: `${siteUrl}/${mode}`,
      total,
      dateModified: dates.pages[`/${mode}`],
    };
  }

  return {
    schemaVersion: 1,
    name: "GOChecklists Pokémon GO checklist data",
    description: "Species and collectible form release and eligibility data tracked by GOChecklists, an unofficial Pokémon GO collection tracker. Release status describes availability over the game's history. Current encounters and event lineups vary.",
    url: checklistDataUrl,
    license: checklistDataLicense,
    creator: projectCreator,
    maintainer: projectCreator,
    sources: {
      pokemon: { url: pokemonDataSourceUrl, dateModified: dates.dataModified },
      forms: { url: formsDataSourceUrl, dateModified: dates.formsDataModified },
      unown: { url: unownDataSourceUrl, dateModified: dates.unownDataModified },
    },
    checklists: {
      dex: checklist(DexModes.DEX, released.size),
      shiny: checklist(DexModes.SHINY, shinyReleased.size),
      lucky: checklist(DexModes.LUCKY, luckyEligible.size),
      unown: { ...checklist(DexModes.UNOWN, unownForms.length), forms: unownForms, deprecated: true },
      shadow: checklist(DexModes.SHADOW, shadowReleased.size),
    },
    pokemonFieldDescriptions: {
      id: "National Pokédex number",
      released: "Included in the released-species Pokédex checklist",
      shinyReleased: "At least one shiny variant has been released in Pokémon GO",
      luckyEligible: "Released and eligible for trades in the LuckyDex checklist",
      shadowReleased: "At least one Shadow variant has been released in Pokémon GO",
    },
    pokemon: pokemonData.map(({ id, name }) => ({
      id,
      name,
      released: released.has(id),
      shinyReleased: shinyReleased.has(id),
      luckyEligible: luckyEligible.has(id),
      shadowReleased: shadowReleased.has(id),
    })),
    forms: Object.entries(pokemonForms).flatMap(([speciesId, forms]) => forms.map((form) => ({
      speciesId: Number(speciesId),
      id: form.id,
      name: form.name,
      released: true,
      shinyReleased: form.shinyAvailable,
      luckyEligible: form.luckyEligible,
      shadowReleased: form.shadowAvailable,
    }))),
  };
}
