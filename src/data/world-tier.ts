// Cold-war / development classification of countries by ISO3.
// 1 = First World  — Western-aligned developed economies (NATO, Western Europe,
//                    Japan, South Korea, Australia/NZ, Israel and similar).
// 2 = Second World — Former Soviet Bloc / historically communist states
//                    (USSR successors, Warsaw Pact, China, Cuba, Vietnam, etc.).
// 3 = Third World  — Non-aligned / developing economies (default).
// 4 = Fourth World — Least Developed Countries (UN LDC list, simplified).
//
// Classification is a simplified, historical heuristic intended for
// at-a-glance grouping; it is not a political endorsement.

export type WorldTier = 1 | 2 | 3 | 4;

export const TIER_LABEL: Record<WorldTier, string> = {
  1: "First World",
  2: "Second World",
  3: "Third World",
  4: "Fourth World",
};

const FIRST: string[] = [
  "USA",
  "CAN",
  "GBR",
  "FRA",
  "DEU",
  "ITA",
  "ESP",
  "PRT",
  "NLD",
  "BEL",
  "LUX",
  "CHE",
  "AUT",
  "SWE",
  "NOR",
  "FIN",
  "DNK",
  "ISL",
  "IRL",
  "GRC",
  "MLT",
  "CYP",
  "AND",
  "MCO",
  "SMR",
  "VAT",
  "LIE",
  "AUS",
  "NZL",
  "JPN",
  "KOR",
  "ISR",
  "SGP",
  "TWN",
  "TUR",
];

const SECOND: string[] = [
  "RUS",
  "BLR",
  "UKR",
  "MDA",
  "POL",
  "CZE",
  "SVK",
  "HUN",
  "ROU",
  "BGR",
  "ALB",
  "SRB",
  "MNE",
  "MKD",
  "BIH",
  "HRV",
  "SVN",
  "EST",
  "LVA",
  "LTU",
  "GEO",
  "ARM",
  "AZE",
  "KAZ",
  "UZB",
  "TKM",
  "KGZ",
  "TJK",
  "MNG",
  "CHN",
  "PRK",
  "CUB",
  "VNM",
];

// Approximation of the UN Least Developed Countries list.
const FOURTH: string[] = [
  "AFG",
  "AGO",
  "BGD",
  "BEN",
  "BFA",
  "BDI",
  "KHM",
  "CAF",
  "TCD",
  "COM",
  "COD",
  "DJI",
  "ERI",
  "ETH",
  "GMB",
  "GIN",
  "GNB",
  "HTI",
  "KIR",
  "LAO",
  "LSO",
  "LBR",
  "MDG",
  "MWI",
  "MLI",
  "MRT",
  "MOZ",
  "MMR",
  "NPL",
  "NER",
  "RWA",
  "STP",
  "SEN",
  "SLE",
  "SLB",
  "SOM",
  "SSD",
  "SDN",
  "TZA",
  "TLS",
  "TGO",
  "TUV",
  "UGA",
  "YEM",
  "ZMB",
];

const MAP: Record<string, WorldTier> = {};
for (const c of FIRST) MAP[c] = 1;
for (const c of SECOND) MAP[c] = 2;
for (const c of FOURTH) MAP[c] = 4;

export function getWorldTier(iso3: string | undefined | null): WorldTier {
  if (!iso3) return 3;
  return MAP[iso3.toUpperCase()] ?? 3;
}
