# GOChecklists

GOChecklists is a free, unofficial Pokémon GO checklist and collection tracker. Check off the Pokémon you've collected, track your progress, and see which Pokémon you're still missing. Your collection is saved in your browser, and no account is required.

**[Use GOChecklists at gochecklists.app](https://gochecklists.app/)**

![GOChecklists homepage with an interactive checklist demo and collection trackers](screenshot.png)

## Pokémon GO checklists

- [Pokédex](https://gochecklists.app/dex) — Track Pokémon species released in Pokémon GO.
- [ShinyDex](https://gochecklists.app/shiny) — Track species with released shiny variants.
- [LuckyDex](https://gochecklists.app/lucky) — Track lucky Pokémon from released, trade-eligible species.
- [ShadowDex](https://gochecklists.app/shadow) — Track species with released Shadow variants.

Pokémon with multiple collectible forms in a checklist have a forms button showing how many forms you have recorded. The four checklists cover released regional variants, alternate forms, patterns, colors, and sizes. A checkmark on a species counts it toward the species total, and individual forms can be recorded in the popup. Enable **Include forms when sorting by Checked** under Settings to keep Pokémon with missing forms alongside unchecked species. Existing UnownDex progress is migrated automatically to the regular Pokédex.

The Share dialog offers an **Include forms** checkbox for including individual missing forms in text and image exports.

The [form catalogue](src/data/forms.ts) is maintained using historical release information from [Bulbapedia](https://bulbapedia.bulbagarden.net/wiki/Form_differences_in_Pok%C3%A9mon_GO), [Serebii](https://www.serebii.net/pokemongo/shiny.shtml), and the [Silph Road collection update](https://www.reddit.com/r/TheSilphRoad/comments/1y829y4/uptodate_complete_pokedex_categories_as_of_season/). Gender differences, temporary battle-only forms, costumes, Mega and Primal evolutions, and Gigantamax appearances are outside the current form catalogue. Form artwork comes from [PokéAPI sprites](https://github.com/PokeAPI/sprites), with Pokémon GO-specific Spinda patterns and Armored Mewtwo artwork referenced from [Serebii](https://www.serebii.net/pokemongo/).

## Public checklist data

The [GOChecklists JSON dataset](https://gochecklists.app/data/checklists.json) provides machine-readable Pokémon GO checklist data generated from the same [Pokémon species data](src/data/pokemon.ts) and [form data](src/data/forms.ts) used by the app. It is updated automatically with each production build and is publicly accessible without an account.

GOChecklists dedicates its original checklist data contributions to the public domain under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). Anyone may copy, modify, and redistribute those contributions for any purpose without attribution. Third-party Pokémon names, trademarks, and artwork remain subject to their respective owners' rights.

- `pokemon` contains species names, National Pokédex numbers, and boolean flags for released species (`released`), shiny releases (`shinyReleased`), lucky eligibility (`luckyEligible`), and Shadow releases (`shadowReleased`).
- `forms` contains released collectible forms with stable `speciesId` and `id` identifiers, display names, and the same availability flags. Lucky eligibility includes forms obtainable by changing or fusing a lucky Pokémon.
- `checklists` contains the URL, name, total, and modification date for each checklist. The legacy `checklists.unown` entry is deprecated and retained for dataset consumers.
- `sources` identifies the source files and their Git-derived modification dates.
- `creator` and `maintainer` identify [TJ VanToll](https://www.tjvantoll.com/), who created and maintains GOChecklists and its checklist dataset.
- `license` links to the CC0 public domain dedication for the checklist data.
- `schemaVersion` identifies the JSON format version. Modification dates are included when they can be verified from Git history.

The availability flags describe releases throughout Pokémon GO's history. Current encounters, events, and Team GO Rocket lineups vary.

## Tech Stack

- [TanStack Start](https://tanstack.com/start) — full-stack React framework (prerendered pages and SPA navigation)
- [TanStack Router](https://tanstack.com/router) — file-based routing
- [Vite](https://vite.dev) — build tool
- [Vitest](https://vitest.dev) — unit testing
- Deployed on [Netlify](https://www.netlify.com)

## Getting Started

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) to view the app.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run tests |

## Install and offline use

GOChecklists can be installed from a supported browser's install option or added to the Home Screen on iOS. After an online visit, the installed app can open all four checklists offline and continues to save your progress in the browser. Pokémon images are cached as you view them. Images that haven't been downloaded yet use a placeholder while offline.

New checklist versions download in the background. Use the Refresh button when an update is ready to load it.

To test the PWA locally, run `npm run build` followed by `npm run preview` and open `http://localhost:4173`. The service worker is enabled in production builds so it does not interfere with the development server.
