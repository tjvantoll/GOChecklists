export const siteUrl = "https://gochecklists.app";
export const publicRoutes = ["/", "/dex", "/shiny", "/lucky", "/unown", "/shadow"] as const;
export const checklistDataPath = "/data/checklists.json";
export const checklistDataUrl = `${siteUrl}${checklistDataPath}`;
export const pokemonDataSourceUrl = "https://github.com/tjvantoll/GOChecklists/blob/main/src/data/pokemon.ts";
export const unownDataSourceUrl = "https://github.com/tjvantoll/GOChecklists/blob/main/src/services/pokemon.ts";

export interface ContentDates {
  dataModified?: string;
  unownDataModified?: string;
  pages: Record<string, string | undefined>;
}
