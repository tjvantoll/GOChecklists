import DexModes from "./DexModes";
import PokemonService from "./pokemon";
import type { Mon } from "./pokemon";

export interface ShareItem {
  name: string;
  imagePath: string;
  formName?: string;
}

export function getShareItems(pageMode: string, mons: readonly Mon[], includeForms: boolean): ShareItem[] {
  const service = new PokemonService();
  return mons.flatMap((mon): ShareItem[] => {
    const forms = includeForms && "id" in mon ? service.getForms(mon.id, pageMode) : [];
    if ("id" in mon && forms.length > 1) {
      return forms.filter((form) => !mon.ownedFormIds?.includes(form.id)).map((form) => ({
        name: mon.name,
        formName: form.name,
        imagePath: service.getFormImagePath(form, pageMode),
      }));
    }
    return mon.owned ? [] : [{ name: mon.name, imagePath: service.getImagePath(mon, pageMode) }];
  });
}

export function getShareTitle(pageMode: string, count: number): string {
  return `${DexModes.getPageTitle(pageMode)} — ${count} missing`;
}

export function getShareText(pageMode: string, items: readonly ShareItem[]): string {
  const names = items.map((item) => item.formName ? `${item.name} (${item.formName})` : item.name).join(", ");
  return `${getShareTitle(pageMode, items.length)}\n\n${names || "Checklist complete!"}`;
}

function loadSprite(src: string, signal: AbortSignal): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    function finish(result: HTMLImageElement | null) {
      signal.removeEventListener("abort", abort);
      image.onload = null;
      image.onerror = null;
      resolve(result);
    }
    function abort() {
      finish(null);
      image.removeAttribute("src");
    }
    signal.addEventListener("abort", abort, { once: true });
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    image.src = src;
  });
}

export async function createShareImage(
  pageMode: string,
  items: readonly ShareItem[],
  signal: AbortSignal,
): Promise<File> {
  const cellWidth = 120;
  const cellHeight = 112;
  const padding = 20;
  const headerHeight = 84;
  const footerHeight = 40;
  const columns = Math.ceil(Math.sqrt(Math.max(1, items.length)));
  const rows = Math.max(1, Math.ceil(items.length / columns));
  const width = Math.max(360, columns * cellWidth + padding * 2);
  const height = headerHeight + rows * cellHeight + footerHeight;
  // Keep large collections within common mobile canvas size limits.
  const scale = Math.min(1, 4096 / width, 4096 / height, Math.sqrt(16_000_000 / (width * height)));
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image generation is unavailable");

  try {
    context.scale(canvas.width / width, canvas.height / height);
    context.fillStyle = "#f8faff";
    context.fillRect(0, 0, width, height);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#172c4b";
    context.font = "bold 25px system-ui, sans-serif";
    context.fillText(DexModes.getPageTitle(pageMode), width / 2, 30, width - padding * 2);
    context.fillStyle = "#54667d";
    context.font = "17px system-ui, sans-serif";
    context.fillText(`${items.length} missing`, width / 2, 59);

    if (items.length === 0) {
      context.fillText("Checklist complete!", width / 2, headerHeight + cellHeight / 2);
    }

    const batchSize = 24;

    // Draw sprites in batches to keep memory and simultaneous requests bounded.
    for (let start = 0; start < items.length; start += batchSize) {
      signal.throwIfAborted();
      const batch = items.slice(start, start + batchSize);
      const sprites = await Promise.all(batch.map((item) => loadSprite(item.imagePath, signal)));
      signal.throwIfAborted();

      batch.forEach((item, offset) => {
        const index = start + offset;
        const row = Math.floor(index / columns);
        const itemsInRow = Math.min(columns, items.length - row * columns);
        const x = (width - itemsInRow * cellWidth) / 2 + index % columns * cellWidth;
        const y = headerHeight + row * cellHeight;
        const centerX = x + cellWidth / 2;
        context.fillStyle = "#ffffff";
        context.strokeStyle = "#e2e8f0";
        context.beginPath();
        context.roundRect(x + 3, y + 3, cellWidth - 6, cellHeight - 6, 10);
        context.fill();
        context.stroke();

        const sprite = sprites[offset];
        if (sprite) {
          context.save();
          context.imageSmoothingEnabled = false;
          if (pageMode === DexModes.SHADOW) {
            context.shadowColor = "#a855f7";
            context.shadowBlur = 13;
          }
          const spriteSize = item.formName ? 72 : 88;
          context.drawImage(sprite, centerX - spriteSize / 2, y + 2, spriteSize, spriteSize);
          context.restore();
        }

        context.fillStyle = "#172c4b";
        context.font = "600 15px system-ui, sans-serif";
        context.fillText(item.name, centerX, y + (item.formName ? 80 : 94), cellWidth - 14);
        if (item.formName) {
          context.fillStyle = "#54667d";
          context.font = "13px system-ui, sans-serif";
          context.fillText(item.formName, centerX, y + 97, cellWidth - 14);
        }
      });
    }

    context.fillStyle = "#54667d";
    context.font = "600 15px system-ui, sans-serif";
    context.fillText("gochecklists.app", width / 2, height - footerHeight / 2);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error("Unable to create the PNG"));
      }, "image/png");
    });
    signal.throwIfAborted();
    return new File([blob], `gochecklists-${pageMode}-missing.png`, { type: "image/png" });
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
