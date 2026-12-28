# GOChecklists

GOChecklists is a free, unofficial Pokémon GO checklist and collection tracker. Check off the Pokémon you've collected, track your progress, and see which Pokémon you're still missing. Your collection is saved in your browser, and no account is required.

**[Use GOChecklists at gochecklists.app](https://gochecklists.app/)**

![GOChecklists homepage with an interactive checklist demo and five collection trackers](screenshot.png)

## Pokémon GO checklists

- [Pokédex](https://gochecklists.app/dex) — Track Pokémon species released in Pokémon GO.
- [ShinyDex](https://gochecklists.app/shiny) — Track species with released shiny variants.
- [LuckyDex](https://gochecklists.app/lucky) — Track lucky Pokémon from released, trade-eligible species.
- [UnownDex](https://gochecklists.app/unown) — Track all 28 Unown letters and symbols.
- [ShadowDex](https://gochecklists.app/shadow) — Track species with released Shadow variants.

## Public checklist data

The [GOChecklists JSON dataset](https://gochecklists.app/data/checklists.json) provides machine-readable Pokémon GO checklist data generated from the same [Pokémon species data](src/data/pokemon.ts) and [Unown form list](src/services/pokemon.ts) used by the app. It is updated automatically with each production build and is publicly accessible without an account.

- `pokemon` contains species names, National Pokédex numbers, and boolean flags for released species (`released`), shiny releases (`shinyReleased`), lucky eligibility (`luckyEligible`), and Shadow releases (`shadowReleased`).
- `checklists` contains the URL, name, total, and modification date for each checklist, with the Unown forms in `checklists.unown.forms`.
- `sources` identifies the source files and their Git-derived modification dates.
- `creator` and `maintainer` identify [TJ VanToll](https://www.tjvantoll.com/), who created and maintains GOChecklists and its checklist dataset.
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

GOChecklists can be installed from a supported browser's install option or added to the Home Screen on iOS. After an online visit, the installed app can open all five checklists offline and continues to save your progress in the browser. Pokémon images are cached as you view them. Images that haven't been downloaded yet use a placeholder while offline.

New checklist versions download in the background. Use the Refresh button when an update is ready to load it.

To test the PWA locally, run `npm run build` followed by `npm run preview` and open `http://localhost:4173`. The service worker is enabled in production builds so it does not interfere with the development server.
