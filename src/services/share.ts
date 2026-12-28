import DexModes from "./DexModes";
import PokemonService from "./pokemon";
import type { Mon } from "./pokemon";

export function getShareTitle(pageMode: string, count: number): string {
  return `${DexModes.getPageTitle(pageMode)} — ${count} missing`;
}

export function getShareText(pageMode: string, mons: readonly Mon[]): string {
  const names = mons.map((mon) => mon.name).join(", ");
  return `${getShareTitle(pageMode, mons.length)}\n\n${names || "Checklist complete!"}`;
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
  mons: readonly Mon[],
  signal: AbortSignal,
): Promise<File> {
  const cellWidth = 120;
  const cellHeight = 112;
  const padding = 20;
  const headerHeight = 84;
  const footerHeight = 40;
  const columns = Math.ceil(Math.sqrt(Math.max(1, mons.length)));
  const rows = Math.max(1, Math.ceil(mons.length / columns));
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
    context.fillText(`${mons.length} missing`, width / 2, 59);

    if (mons.length === 0) {
      context.fillText("Checklist complete!", width / 2, headerHeight + cellHeight / 2);
    }

    const pokemonService = new PokemonService();
    const batchSize = 24;

    // Draw sprites in batches to keep memory and simultaneous requests bounded.
    for (let start = 0; start < mons.length; start += batchSize) {
      signal.throwIfAborted();
      const batch = mons.slice(start, start + batchSize);
      const sprites = await Promise.all(batch.map((mon) => loadSprite(pokemonService.getImagePath(mon, pageMode), signal)));
      signal.throwIfAborted();

      batch.forEach((mon, offset) => {
        const index = start + offset;
        const row = Math.floor(index / columns);
        const itemsInRow = Math.min(columns, mons.length - row * columns);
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
          context.drawImage(sprite, centerX - 44, y + 2, 88, 88);
          context.restore();
        }

        context.fillStyle = "#172c4b";
        context.font = "600 15px system-ui, sans-serif";
        context.fillText(mon.name, centerX, y + 94, cellWidth - 14);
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
