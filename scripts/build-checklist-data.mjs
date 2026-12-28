import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { getChecklistData } from "../src/services/checklist-data.ts";
import { checklistDataPath } from "../src/services/site.ts";
import { getContentDates } from "./content-dates.ts";

const output = join(resolve("dist/client"), checklistDataPath);
const dataset = getChecklistData(getContentDates());
await mkdir(dirname(output), { recursive: true });
await writeFile(output, `${JSON.stringify(dataset)}\n`);
console.log(`Generated public checklist data with ${dataset.pokemon.length} Pokémon species.`);
