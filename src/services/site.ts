export const siteUrl = "https://gochecklists.app";
export const publicRoutes = ["/", "/dex", "/shiny", "/lucky", "/shadow"] as const;
export const checklistDataPath = "/data/checklists.json";
export const checklistDataUrl = `${siteUrl}${checklistDataPath}`;
export const checklistDataLicense = "https://creativecommons.org/publicdomain/zero/1.0/";
export const pokemonDataSourceUrl = "https://github.com/tjvantoll/GOChecklists/blob/main/src/data/pokemon.ts";
export const formsDataSourceUrl = "https://github.com/tjvantoll/GOChecklists/blob/main/src/data/forms.ts";
export const unownDataSourceUrl = "https://github.com/tjvantoll/GOChecklists/blob/main/src/services/pokemon.ts";

export const projectCreator = {
  id: "https://www.tjvantoll.com/#person",
  name: "TJ VanToll",
  url: "https://www.tjvantoll.com/",
  sameAs: ["https://github.com/tjvantoll"],
};

export interface ContentDates {
  dataModified?: string;
  formsDataModified?: string;
  unownDataModified?: string;
  pages: Record<string, string | undefined>;
}
