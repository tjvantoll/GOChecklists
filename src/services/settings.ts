export default class SettingsService {
  readSortOrder(pageMode: string): string | null {
    if (typeof localStorage === "undefined") return null;
    return localStorage.getItem(this.getSortOrderKey(pageMode));
  }
  writeSortOrder(sortOrder: string, pageMode: string): void {
    localStorage.setItem(this.getSortOrderKey(pageMode), sortOrder);
  }

  readIncludeFormsInCheckedSort(): boolean {
    return typeof localStorage !== "undefined" && localStorage.getItem("includeFormsInCheckedSort") === "true";
  }

  writeIncludeFormsInCheckedSort(value: boolean): void {
    localStorage.setItem("includeFormsInCheckedSort", String(value));
  }

  getSortOrderKey(pageMode: string): string {
    return `sortOrder-${pageMode}`;
  }
}
