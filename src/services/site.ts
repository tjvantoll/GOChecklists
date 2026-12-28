export const siteUrl = "https://gochecklists.app";
export const publicRoutes = ["/", "/dex", "/shiny", "/lucky", "/unown", "/shadow"] as const;

export interface ContentDates {
  dataModified?: string;
  pages: Record<string, string | undefined>;
}
