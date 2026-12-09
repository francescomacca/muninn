# Muninn roadmap

This file collects where Muninn may go next. None of it is a rule: the rules are in `CLAUDE.md`. An item moves into `CLAUDE.md` only when the user decides to adopt it.

## Long-term vision

Muninn may grow into a geopolitical and economic analysis platform for the general public: the globe, country profiles, comparison and table, plus a geopolitical analysis section that uses AI to help explain events, tensions, alliances, conflicts and international relations.

The aim is to make complex geopolitical information accessible, transparent and understandable, without giving up accuracy.

## Current phase: data

The data phase is finished when every item below is done:

- [ ] Each observation records its publication date (e.g. World Bank `lastupdated`) and its retrieval date, next to the reference year.
- [x] `src/data/trade.ts` has a year and a link for every value; values that can't be sourced become "n/a" or the dataset is removed (with the user's approval). Removed in #11.
- [ ] The other static datasets are audited for source, year, link and how their values were produced. Done in #11: `human-rights.ts` and `world-tier.ts` removed; `src/lib/alliances.ts` re-checked against official member pages, with links and the check date. Still to do: `continents.ts`.
- [ ] How the GeoJSON and each source treat disputed territories is documented.
- [ ] The final list of indicators for this phase is written down.
- [ ] A test fails when a displayed value lacks a source, a year or a link (needs a test framework: a new dependency, to be approved).

## AI-assisted geopolitical analysis (not started)

### Before any work starts

- The data phase above is finished.
- A short offline experiment, not deployed: one analysis of one pair of countries, built only from Muninn's verified data and cited sources, reviewed by hand. If it invents facts or editorializes, stop there.
- To verify before publishing any AI text:
  - transparency obligations for AI-generated text (e.g. Article 50 of the EU AI Act) and the date they apply from;
  - the licences of event and news sources (e.g. ACLED, GDELT, media content);
  - defamation risk for statements about real people and institutions.
- Open technical questions: model provider, server-side API keys, CSP changes, running costs, how often the content is updated.
- Name and placement: the AI section lives on its own page, visually distinct from the data. The name "Geopolitical Intelligence Platform" may read as a spy or defense tool to the general public.

### Safeguards proposed for that feature

- Separate documented facts from analytical interpretation.
- Support every factual claim with an identifiable source and link.
- Label AI-generated analysis clearly.
- Never invent events, statements, sources, statistics or quotations.
- Never present speculation, predictions or forecasts as established fact.
- Explain uncertainty when evidence is incomplete or conflicting.
- Avoid politically biased conclusions; don't attribute unsupported intentions to governments, institutions or people.
- Never alter datasets or replace missing values. The AI layer stays separate from the verified data layer.

## Broader sources (not adopted)

A possible source hierarchy, for when sources beyond institutional data are needed:

1. Primary and institutional: UN, World Bank, IMF, OECD, WTO, national statistical offices, governments.
2. Academic and research: universities, peer-reviewed publications, recognized research institutes.
3. Established media: reputable international and national news organizations.
4. Other verifiable sources, which need stronger verification.

The hierarchy indicates general authority, not automatic correctness. Secondary reporting is never equivalent to an official dataset.

## Derived indicators (not adopted)

Values calculated by Muninn from source data, allowed only if:

- the formula is documented and reproducible;
- every input variable, source and reference period is preserved;
- units and methods are consistent, and missing inputs are handled explicitly;
- a derived value is never presented as a value published by the source.

Composite indicators, scores or undocumented estimates need the user's explicit approval.
