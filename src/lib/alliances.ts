// Memberships of international organizations, by ISO3 country code.
//
// Each list was copied from the organization's own official website on the date in
// MEMBERSHIPS_CHECKED, using the page in `url`. Organizations whose official member
// list could not be read from an official site (OPEC, League of Arab States) or that
// have no permanent secretariat publishing one (G7, G20, BRICS) are not included.
// Re-check the pages and update the date when membership changes.

export const MEMBERSHIPS_CHECKED = "2026-12-09";

export type Membership = {
  /** Text shown in the UI, e.g. "NATO" or "EU candidate". */
  label: string;
  /** Official page listing the members (or candidates). */
  url: string;
};

type Group = Membership & { members: ReadonlySet<string> };

// prettier-ignore
const GROUPS: Group[] = [
  {
    label: "NATO",
    url: "https://www.nato.int/cps/en/natohq/nato_countries.htm",
    members: new Set([
      "ALB", "BEL", "BGR", "CAN", "HRV", "CZE", "DNK", "EST", "FIN", "FRA", "DEU",
      "GRC", "HUN", "ISL", "ITA", "LVA", "LTU", "LUX", "MNE", "MKD", "NOR", "POL",
      "PRT", "ROU", "SVK", "SVN", "ESP", "SWE", "NLD", "TUR", "GBR", "USA",
    ]),
  },
  {
    // Listed by NATO as aspirant countries on its "Enlargement and Article 10" page.
    label: "NATO aspirant",
    url: "https://www.nato.int/cps/en/natohq/topics_49212.htm",
    members: new Set(["BIH", "GEO", "UKR"]),
  },
  {
    label: "EU",
    url: "https://european-union.europa.eu/principles-countries-history/eu-countries_en",
    members: new Set([
      "AUT", "BEL", "BGR", "HRV", "CYP", "CZE", "DNK", "EST", "FIN", "FRA", "DEU",
      "GRC", "HUN", "IRL", "ITA", "LVA", "LTU", "LUX", "MLT", "NLD", "POL", "PRT",
      "ROU", "SVK", "SVN", "ESP", "SWE",
    ]),
  },
  {
    // "Candidate countries" section; potential candidates are not included.
    label: "EU candidate",
    url: "https://european-union.europa.eu/principles-countries-history/eu-enlargement_en",
    members: new Set(["ALB", "BIH", "GEO", "MDA", "MNE", "MKD", "SRB", "TUR", "UKR"]),
  },
  {
    label: "ASEAN",
    url: "https://asean.org/member-states/",
    members: new Set([
      "BRN", "KHM", "IDN", "LAO", "MYS", "MMR", "PHL", "SGP", "THA", "TLS", "VNM",
    ]),
  },
  {
    label: "African Union",
    url: "https://au.int/en/member_states/countryprofiles2",
    members: new Set([
      // Central Africa
      "BDI", "CMR", "CAF", "TCD", "COG", "COD", "GNQ", "GAB", "STP",
      // Eastern Africa
      "COM", "DJI", "ERI", "ETH", "KEN", "MDG", "MUS", "RWA", "SYC", "SOM", "SSD",
      "SDN", "TZA", "UGA",
      // Northern Africa (ESH: Sahrawi Arab Democratic Republic)
      "DZA", "EGY", "LBY", "MRT", "MAR", "ESH", "TUN",
      // Southern Africa
      "AGO", "BWA", "SWZ", "LSO", "MWI", "MOZ", "NAM", "ZAF", "ZMB", "ZWE",
      // Western Africa
      "BEN", "BFA", "CPV", "CIV", "GMB", "GHA", "GIN", "GNB", "LBR", "MLI", "NER",
      "NGA", "SEN", "SLE", "TGO",
    ]),
  },
];

/** Labels of every organization covered, for the "none of these" message. */
export const COVERED_ORGANIZATIONS = ["NATO", "EU", "ASEAN", "African Union"];

export function getMemberships(iso3: string): Membership[] {
  const id = iso3.toUpperCase();
  return GROUPS.filter((g) => g.members.has(id)).map(({ label, url }) => ({ label, url }));
}
