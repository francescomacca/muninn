# CLAUDE.md

## What this is

Muninn is a dashboard of country-level geopolitical and macroeconomic data on a 3D globe. Users click a country to open its profile, compare two countries, or browse a table of all countries.

The project is in its data phase: the goal is complete, sourced and verifiable data for every country. Longer-term ideas, including any AI feature, are collected in `ROADMAP.md`. They are not rules: this file is.

## Principles

### Accuracy and provenance

- Every value shown has a source, a year and a link to that source.
- Never fabricate, assume or silently modify data.
- Show the reference year or period of every time-dependent value. An older observation may be shown when it is the latest available, but never imply that it describes the present.
- Where the source provides them, also record: the indicator's name and definition, its unit, the publication date (when the source published or last updated the data) and the retrieval date (when Muninn fetched it), plus known methodological limitations. Reference period, publication date and retrieval date are different things: never confuse them.

### Missing data

- If a value is missing, show "n/a". Never fill gaps with estimates.
- Never show 0 when the value is unknown.
- Keep missing data distinct from failures: an API, network or parsing error is reported as an error, not shown as "n/a".

### Sources

- Prefer primary and institutional sources (UN, World Bank, IMF, OECD, WTO, national statistical offices). Wikidata is used only through documented properties.
- Record the original source, not an article or page that quotes it.
- When sources disagree, show or document the discrepancy. Never silently pick one.
- Every value in `src/data/` is transcribed from a named source, with its year and link. Never supply data values from memory, including a model's memory.

### No AI-generated content

- No AI-generated content anywhere: no summaries, estimates or text written by a model.
- Explanations of technical terms (e.g. PPP, Gini index) use the source's own definition, with a link.

### Neutrality

- No judgment on values: no "winners", no good/bad colors, no rankings framed as better or worse. Plain numeric comparisons and sorting by value are fine.
- Visualizations inform; they never imply a political or moral judgment.
- Country names, borders and disputed territories follow the source in use. Where sources differ, document the difference instead of choosing a side.

### Language

- The UI is in English.
- Always reply to the user in Italian.

## Stack

- TanStack Start (React 19, TypeScript, Vite), file-based routing with TanStack Router
- TanStack Query for fetching and caching data
- `react-globe.gl` / three.js for the globe
- Tailwind CSS 4 and shadcn/ui
- Bun as package manager and runtime
- Data (public APIs, no keys): World Bank country API and World Development Indicators (names, capitals, regions, income groups, all numeric indicators); Wikidata SPARQL (languages, currencies, borders); plus static files (UN M49 snapshot, country shapes, organization memberships copied from official websites)

Don't introduce a new framework, a major dependency or an external service without discussing it first.

## Structure

- `src/routes/` pages (`index.tsx` is the main dashboard). `src/routeTree.gen.ts` is generated: don't edit it by hand.
- `src/components/` app components (globe, country panel, compare view, table)
- `src/components/ui/` shadcn/ui primitives
- `src/lib/` API clients (`worldbank.ts`, `wikidata.ts`, `countries.ts`), indicator registry (`indicators.ts`), queries (`queries.ts`), memberships with official sources (`alliances.ts`), choropleth logic, helpers
- `src/data/` static datasets: country shapes (`countries-lite.json`), UN M49 subregions (`un-m49.ts`), continents
- `scripts/` maintenance scripts (`update-un-m49.ts` regenerates `src/data/un-m49.ts`)
- `public/` globe textures
- `.claude/agents/` subagent definitions
- Import from `src` with the `@/` alias.

This list may not name every file: inspect the code before relying on it.

## Commands

```bash
bun install      # install dependencies
bun run dev      # dev server at http://localhost:8080
bun run build    # production build
bun run lint     # ESLint
```

Use the scripts in `package.json`; don't assume others exist.

## Deployment

Vercel builds and deploys the site from GitHub: a push to `main` updates production, and each pull request gets a preview deployment. The Nitro Vite plugin (`nitro()` in `vite.config.ts`) packages the server for Vercel.

Never deploy directly or change production configuration without the user's authorization.

## Working rules

- One branch per change. Never commit or push directly to `main`, and never merge a pull request without the user's explicit authorization.
- Inspect existing code before changing it. Keep changes small and focused; no unrelated changes.
- Ask before:
  - deleting files or features;
  - adding, removing or replacing dependencies;
  - changing architecture or infrastructure;
  - adding or changing data sources, external APIs or data contracts;
  - substantial changes to the user experience;
  - any destructive operation.
- Before every commit:
  - `bun run build` passes;
  - `bun run lint` reports no errors in the files you changed;
  - relevant tests pass, when there are any;
  - the diff contains no unintended changes and respects the principles above.
- If a command fails, investigate and report it. Never claim that something passed when it did not.

## Subagents

Specialized subagents live in `.claude/agents/`:

- `data-engineer`: API clients, data normalization, caching, provenance
- `geospatial-analyst`: GeoJSON, ISO codes, boundaries, globe visualization
- `frontend-engineer`: React, TypeScript, routes, components, UI
- `qa-tester`: build validation, regressions, edge cases (read-only)
- `data-integrity-auditor`: sources, years, units, missing values, consistency (read-only)
- `security-reviewer`: dependencies, secrets, API security, headers, CSP (read-only)

Subagents follow this file, work only within their scope, never invent data, sources or requirements, and report assumptions and unresolved issues. They don't create branches, commit, push or merge: git is the main agent's job.

The main agent splits the task, picks the subagents, prevents conflicting edits to the same files, reviews their output, runs the final validation and reports to the user. It remains accountable for the result.

## Security

- Never expose or commit API keys, credentials, tokens or `.env` files with secrets.
- Validate external API responses and handle network failures, timeouts and rate limits explicitly.
- Preserve the existing security headers and CSP (`src/lib/security-headers.ts`). A new origin called from the browser must be added to `connect-src`.
- Report vulnerabilities you find; don't ignore them silently.

## Reporting

At the end of a task, tell the user:

1. what changed and in which files;
2. which subagents were involved, if any;
3. which checks were run, with their real result;
4. known limitations or open issues;
5. whether a commit or pull request was created.
