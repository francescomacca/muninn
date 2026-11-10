// Continent classification per ISO3 (geopolitical convention used in this app).
// Codes: NA=North America, SA=South America, EU=Europe, AF=Africa, AS=Asia, OC=Oceania, AN=Antarctica.
export type Continent = "NA" | "SA" | "EU" | "AF" | "AS" | "OC" | "AN";

const MAP: Record<string, Continent> = {
  // North America
  CAN: "NA", USA: "NA", MEX: "NA", GTM: "NA", BLZ: "NA", SLV: "NA", HND: "NA",
  NIC: "NA", CRI: "NA", PAN: "NA", CUB: "NA", JAM: "NA", HTI: "NA", DOM: "NA",
  BHS: "NA", BRB: "NA", TTO: "NA", LCA: "NA", DMA: "NA", GRL: "NA", PRI: "NA",
  ABW: "NA", CUW: "NA", SXM: "NA", BLM: "NA", MAF: "NA", MSR: "NA",
  // South America
  ARG: "SA", BOL: "SA", BRA: "SA", CHL: "SA", COL: "SA", ECU: "SA", GUY: "SA",
  PRY: "SA", PER: "SA", SUR: "SA", URY: "SA", VEN: "SA", FLK: "SA", SGS: "SA",
  // Europe (Russia included per project convention)
  ALB: "EU", AND: "EU", AUT: "EU", BEL: "EU", BGR: "EU", BIH: "EU", BLR: "EU",
  CHE: "EU", CZE: "EU", DEU: "EU", DNK: "EU", ESP: "EU", EST: "EU", FIN: "EU",
  FRA: "EU", GBR: "EU", GIB: "EU", GRC: "EU", HRV: "EU", HUN: "EU", IRL: "EU",
  ISL: "EU", ITA: "EU", LIE: "EU", LTU: "EU", LUX: "EU", LVA: "EU", MCO: "EU",
  MDA: "EU", MKD: "EU", MLT: "EU", MNE: "EU", NLD: "EU", NOR: "EU", POL: "EU",
  PRT: "EU", ROU: "EU", RUS: "EU", SMR: "EU", SRB: "EU", SVK: "EU", SVN: "EU",
  SWE: "EU", UKR: "EU", VAT: "EU", IMN: "EU", JEY: "EU", CYP: "EU",
  // Africa
  DZA: "AF", AGO: "AF", BEN: "AF", BWA: "AF", BFA: "AF", BDI: "AF", CPV: "AF",
  CMR: "AF", CAF: "AF", TCD: "AF", COM: "AF", COG: "AF", COD: "AF", CIV: "AF",
  DJI: "AF", EGY: "AF", GNQ: "AF", ERI: "AF", SWZ: "AF", ETH: "AF", GAB: "AF",
  GMB: "AF", GHA: "AF", GIN: "AF", GNB: "AF", KEN: "AF", LSO: "AF", LBR: "AF",
  LBY: "AF", MDG: "AF", MWI: "AF", MLI: "AF", MRT: "AF", MUS: "AF", MAR: "AF",
  MOZ: "AF", NAM: "AF", NER: "AF", NGA: "AF", RWA: "AF", STP: "AF", SEN: "AF",
  SYC: "AF", SLE: "AF", SOM: "AF", ZAF: "AF", SSD: "AF", SDN: "AF", TZA: "AF",
  TGO: "AF", TUN: "AF", UGA: "AF", ZMB: "AF", ZWE: "AF", ESH: "AF",
  // Asia
  AFG: "AS", ARM: "AS", AZE: "AS", BHR: "AS", BGD: "AS", BTN: "AS", BRN: "AS",
  KHM: "AS", CHN: "AS", GEO: "AS", IND: "AS", IDN: "AS", IRN: "AS", IRQ: "AS",
  ISR: "AS", JPN: "AS", JOR: "AS", KAZ: "AS", PRK: "AS", KOR: "AS", KWT: "AS",
  KGZ: "AS", LAO: "AS", LBN: "AS", MYS: "AS", MDV: "AS", MNG: "AS", MMR: "AS",
  NPL: "AS", OMN: "AS", PAK: "AS", PSE: "AS", PHL: "AS", QAT: "AS", SAU: "AS",
  SGP: "AS", LKA: "AS", SYR: "AS", TWN: "AS", TJK: "AS", THA: "AS", TLS: "AS",
  TUR: "AS", TKM: "AS", ARE: "AS", UZB: "AS", VNM: "AS", YEM: "AS", HKG: "AS",
  MAC: "AS",
  // Oceania
  AUS: "OC", FJI: "OC", KIR: "OC", MHL: "OC", FSM: "OC", NRU: "OC", NZL: "OC",
  PLW: "OC", PNG: "OC", WSM: "OC", SLB: "OC", TON: "OC", TUV: "OC", VUT: "OC",
  NCL: "OC", PYF: "OC", GUM: "OC", NIU: "OC", NFK: "OC",
  // Antarctica
  ATA: "AN", ATF: "AN", HMD: "AN",
};

// Name-based fallback for features missing ISO3 in the GeoJSON.
const NAME_MAP: Record<string, Continent> = {
  "Dhekelia Sovereign Base Area": "AS",
  "Akrotiri Sovereign Base Area": "AS",
  "Northern Cyprus": "AS",
  "Somaliland": "AF",
  "France": "EU",
  "Norway": "EU",
  "Kosovo": "EU",
  "Brazilian Island": "SA",
  "Southern Patagonian Ice Field": "SA",
  "Siachen Glacier": "AS",
  "Baykonur Cosmodrome": "AS",
  "Bir Tawil": "AF",
  "Coral Sea Islands": "OC",
  "Clipperton Island": "OC",
  "Ashmore and Cartier Islands": "OC",
  "Bajo Nuevo Bank (Petrel Is.)": "NA",
  "Serranilla Bank": "NA",
  "Scarborough Reef": "AS",
};

export function getContinent(iso3: string, name?: string): Continent | null {
  if (iso3 && MAP[iso3]) return MAP[iso3];
  if (name && NAME_MAP[name]) return NAME_MAP[name];
  return null;
}

export const CONTINENT_LABEL: Record<Continent, string> = {
  NA: "Nord America",
  SA: "Sud America",
  EU: "Europa",
  AF: "Africa",
  AS: "Asia",
  OC: "Oceania",
  AN: "Antartide",
};
