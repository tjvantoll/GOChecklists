import SortModes from "./SortModes.ts";

export default class DexModes {
  static DEX = "dex";
  static SHINY = "shiny";
  static LUCKY = "lucky";
  static UNOWN = "unown";
  static SHADOW = "shadow";

  static getPageTitle(mode: string): string {
    switch (mode) {
      case DexModes.DEX:
        return "Pokédex";
      case DexModes.SHINY:
        return "ShinyDex";
      case DexModes.LUCKY:
        return "LuckyDex";
      case DexModes.UNOWN:
        return "UnownDex";
      case DexModes.SHADOW:
        return "ShadowDex";
      default:
        throw new Error("Unknown page mode");
    }
  }

  static getSaveKey(mode: string): string {
    switch (mode) {
      case DexModes.DEX:
        return "dex";
      case DexModes.SHINY:
        return "shinies";
      case DexModes.LUCKY:
        return "luckies";
      case DexModes.UNOWN:
        return "unown";
      case DexModes.SHADOW:
        return "shadows";
      default:
        throw new Error();
    }
  }

  static getDefaultSortOrder(mode: string): string {
    return mode === DexModes.UNOWN ? SortModes.NAME : SortModes.ID;
  }
}
