# nation-atlas

Early draft of AtlasFocus ([atlasfocus.world](https://atlasfocus.world)), a dashboard of country-level geopolitical and macroeconomic data on a 3D globe. Click a country to open its profile, or compare two countries side by side.

## Stack

- TanStack Start with React 19 and TypeScript
- `react-globe.gl` (three.js) for the globe
- Tailwind CSS 4 and shadcn/ui components
- Cloudflare Workers for deployment (`wrangler.jsonc`)

Country data comes from the [REST Countries](https://restcountries.com) and [World Bank](https://data.worldbank.org) APIs, plus static files in `src/data` and `public`.

## Running locally

```bash
bun install
bun run dev
```

`bun run build` creates a production build. Some server features read environment variables that are not committed; put them in a local `.env`, which git ignores.

## Status

This is a work in progress. The AI-generated news and estimates still in the code will be removed. In their place the site will show only sourced values, and "n/a" when data is missing.
