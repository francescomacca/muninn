# CLAUDE.md

## What this is

AtlasFocus is a dashboard of country-level geopolitical and macroeconomic data on a 3D globe. Users click a country to open its profile, compare two countries, or browse a table of all countries.

## Principles

- Every value shown has a source, a year and a link to that source.
- If a value is missing, show "n/a". Never fill gaps with estimates.
- No AI-generated content anywhere: no summaries, estimates or text written by a model.
- No judgment on values: no "winners", no good/bad colors, no rankings framed as better or worse.
- The UI is in English.

## Stack

- TanStack Start (React 19, TypeScript, Vite), file-based routing with TanStack Router
- `react-globe.gl` / three.js for the globe, MapLibre for the 2D map
- Tailwind CSS 4 and shadcn/ui
- Data: REST Countries and World Bank APIs (public, no keys), plus static files

## Structure

- `src/routes/` pages (`index.tsx` is the main dashboard). `src/routeTree.gen.ts` is generated: don't edit it by hand.
- `src/components/` app components (globe, map, country panel, compare view, table)
- `src/components/ui/` shadcn/ui primitives
- `src/lib/` API clients (`countries.ts`, `worldbank.ts`), choropleth logic, helpers
- `src/data/` static curated datasets (trade, human rights, continents)
- `public/` GeoJSON country shapes
- Import from `src` with the `@/` alias.

## Commands

```bash
bun install      # install dependencies
bun run dev      # dev server at http://localhost:8080
bun run build    # production build
bun run lint     # ESLint
```

## Deployment

Vercel builds and deploys the site from GitHub: a push to `main` updates production, and each pull request gets a preview deployment. The Nitro Vite plugin (`nitro()` in `vite.config.ts`) packages the server for Vercel.

## Working rules

- One branch per change. Never commit directly to `main`.
- Ask before deleting files or adding dependencies.
- Make sure `bun run build` passes before every commit.
- Always reply to the user in Italian.
