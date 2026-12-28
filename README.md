# GOChecklists

GOChecklists is a React app that allows you to track your Pokédex completion in Pokémon GO.

![GOChecklists app](screenshot.png)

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
