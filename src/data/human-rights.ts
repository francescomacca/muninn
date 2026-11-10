// Curated human-rights indicators by ISO3 country code.
// Sources (approximate, year ~2023):
// - Freedom House Global Freedom Score (0-100, higher = freer)
// - RSF World Press Freedom Index (0-100, higher = freer press)
// - EIU Democracy Index (0-10)
// - WEF Global Gender Gap (0-1, higher = more equal)
//
// Values are illustrative and rounded. Countries not listed return null
// and the UI shows "Data not available".

export type HumanRights = {
  freedomScore: number; // 0-100
  pressFreedom: number; // 0-100
  democracyIndex: number; // 0-10
  genderGap: number; // 0-1
  category: "Free" | "Partly Free" | "Not Free";
};

const RIGHTS: Record<string, HumanRights> = {
  ITA: { freedomScore: 90, pressFreedom: 70, democracyIndex: 7.69, genderGap: 0.71, category: "Free" },
  FRA: { freedomScore: 89, pressFreedom: 78, democracyIndex: 8.07, genderGap: 0.78, category: "Free" },
  DEU: { freedomScore: 94, pressFreedom: 82, democracyIndex: 8.80, genderGap: 0.81, category: "Free" },
  GBR: { freedomScore: 91, pressFreedom: 78, democracyIndex: 8.28, genderGap: 0.79, category: "Free" },
  ESP: { freedomScore: 90, pressFreedom: 76, democracyIndex: 8.07, genderGap: 0.79, category: "Free" },
  PRT: { freedomScore: 96, pressFreedom: 88, democracyIndex: 7.95, genderGap: 0.78, category: "Free" },
  NLD: { freedomScore: 97, pressFreedom: 87, democracyIndex: 9.00, genderGap: 0.78, category: "Free" },
  BEL: { freedomScore: 96, pressFreedom: 84, democracyIndex: 7.64, genderGap: 0.80, category: "Free" },
  CHE: { freedomScore: 96, pressFreedom: 82, democracyIndex: 9.14, genderGap: 0.79, category: "Free" },
  AUT: { freedomScore: 93, pressFreedom: 80, democracyIndex: 8.20, genderGap: 0.78, category: "Free" },
  SWE: { freedomScore: 100, pressFreedom: 88, democracyIndex: 9.39, genderGap: 0.82, category: "Free" },
  NOR: { freedomScore: 100, pressFreedom: 92, democracyIndex: 9.81, genderGap: 0.88, category: "Free" },
  FIN: { freedomScore: 100, pressFreedom: 90, democracyIndex: 9.30, genderGap: 0.86, category: "Free" },
  DNK: { freedomScore: 97, pressFreedom: 89, democracyIndex: 9.28, genderGap: 0.78, category: "Free" },
  ISL: { freedomScore: 94, pressFreedom: 90, democracyIndex: 9.45, genderGap: 0.91, category: "Free" },
  IRL: { freedomScore: 97, pressFreedom: 84, democracyIndex: 9.19, genderGap: 0.79, category: "Free" },
  POL: { freedomScore: 81, pressFreedom: 67, democracyIndex: 7.18, genderGap: 0.72, category: "Free" },
  CZE: { freedomScore: 91, pressFreedom: 80, democracyIndex: 7.97, genderGap: 0.71, category: "Free" },
  HUN: { freedomScore: 65, pressFreedom: 56, democracyIndex: 6.64, genderGap: 0.69, category: "Partly Free" },
  GRC: { freedomScore: 84, pressFreedom: 58, democracyIndex: 7.97, genderGap: 0.71, category: "Free" },
  ROU: { freedomScore: 83, pressFreedom: 70, democracyIndex: 6.45, genderGap: 0.72, category: "Free" },
  UKR: { freedomScore: 50, pressFreedom: 65, democracyIndex: 5.06, genderGap: 0.71, category: "Partly Free" },
  RUS: { freedomScore: 13, pressFreedom: 30, democracyIndex: 2.22, genderGap: 0.71, category: "Not Free" },
  BLR: { freedomScore: 8, pressFreedom: 32, democracyIndex: 1.99, genderGap: 0.75, category: "Not Free" },
  TUR: { freedomScore: 33, pressFreedom: 33, democracyIndex: 4.33, genderGap: 0.62, category: "Not Free" },
  USA: { freedomScore: 83, pressFreedom: 72, democracyIndex: 7.85, genderGap: 0.75, category: "Free" },
  CAN: { freedomScore: 97, pressFreedom: 81, democracyIndex: 8.69, genderGap: 0.77, category: "Free" },
  MEX: { freedomScore: 60, pressFreedom: 54, democracyIndex: 5.14, genderGap: 0.77, category: "Partly Free" },
  BRA: { freedomScore: 72, pressFreedom: 65, democracyIndex: 6.78, genderGap: 0.73, category: "Free" },
  ARG: { freedomScore: 85, pressFreedom: 67, democracyIndex: 6.62, genderGap: 0.74, category: "Free" },
  CHL: { freedomScore: 94, pressFreedom: 75, democracyIndex: 8.22, genderGap: 0.78, category: "Free" },
  COL: { freedomScore: 70, pressFreedom: 59, democracyIndex: 6.55, genderGap: 0.75, category: "Partly Free" },
  VEN: { freedomScore: 15, pressFreedom: 38, democracyIndex: 2.31, genderGap: 0.74, category: "Not Free" },
  CUB: { freedomScore: 12, pressFreedom: 30, democracyIndex: 2.65, genderGap: 0.74, category: "Not Free" },
  CHN: { freedomScore: 9, pressFreedom: 22, democracyIndex: 2.12, genderGap: 0.68, category: "Not Free" },
  JPN: { freedomScore: 96, pressFreedom: 64, democracyIndex: 8.40, genderGap: 0.65, category: "Free" },
  KOR: { freedomScore: 83, pressFreedom: 71, democracyIndex: 8.09, genderGap: 0.68, category: "Free" },
  PRK: { freedomScore: 3, pressFreedom: 21, democracyIndex: 1.08, genderGap: 0.0, category: "Not Free" },
  IND: { freedomScore: 66, pressFreedom: 36, democracyIndex: 7.18, genderGap: 0.65, category: "Partly Free" },
  PAK: { freedomScore: 35, pressFreedom: 39, democracyIndex: 4.13, genderGap: 0.58, category: "Not Free" },
  BGD: { freedomScore: 40, pressFreedom: 35, democracyIndex: 5.87, genderGap: 0.72, category: "Partly Free" },
  IDN: { freedomScore: 58, pressFreedom: 51, democracyIndex: 6.71, genderGap: 0.70, category: "Partly Free" },
  PHL: { freedomScore: 58, pressFreedom: 44, democracyIndex: 6.62, genderGap: 0.79, category: "Partly Free" },
  THA: { freedomScore: 30, pressFreedom: 50, democracyIndex: 6.35, genderGap: 0.72, category: "Not Free" },
  VNM: { freedomScore: 19, pressFreedom: 26, democracyIndex: 3.08, genderGap: 0.71, category: "Not Free" },
  MYS: { freedomScore: 50, pressFreedom: 53, democracyIndex: 7.30, genderGap: 0.68, category: "Partly Free" },
  SGP: { freedomScore: 47, pressFreedom: 55, democracyIndex: 6.18, genderGap: 0.73, category: "Partly Free" },
  AUS: { freedomScore: 95, pressFreedom: 80, democracyIndex: 8.66, genderGap: 0.78, category: "Free" },
  NZL: { freedomScore: 99, pressFreedom: 84, democracyIndex: 9.61, genderGap: 0.84, category: "Free" },
  SAU: { freedomScore: 7, pressFreedom: 24, democracyIndex: 2.08, genderGap: 0.64, category: "Not Free" },
  ARE: { freedomScore: 17, pressFreedom: 42, democracyIndex: 2.90, genderGap: 0.71, category: "Not Free" },
  ISR: { freedomScore: 74, pressFreedom: 53, democracyIndex: 7.80, genderGap: 0.73, category: "Free" },
  IRN: { freedomScore: 11, pressFreedom: 22, democracyIndex: 1.96, genderGap: 0.58, category: "Not Free" },
  IRQ: { freedomScore: 29, pressFreedom: 38, democracyIndex: 3.51, genderGap: 0.55, category: "Not Free" },
  EGY: { freedomScore: 18, pressFreedom: 35, democracyIndex: 2.93, genderGap: 0.63, category: "Not Free" },
  ZAF: { freedomScore: 79, pressFreedom: 76, democracyIndex: 7.05, genderGap: 0.78, category: "Free" },
  NGA: { freedomScore: 43, pressFreedom: 50, democracyIndex: 4.23, genderGap: 0.64, category: "Partly Free" },
  KEN: { freedomScore: 53, pressFreedom: 60, democracyIndex: 5.05, genderGap: 0.71, category: "Partly Free" },
  ETH: { freedomScore: 21, pressFreedom: 48, democracyIndex: 3.10, genderGap: 0.71, category: "Not Free" },
  MAR: { freedomScore: 37, pressFreedom: 42, democracyIndex: 5.04, genderGap: 0.66, category: "Partly Free" },
  TUN: { freedomScore: 56, pressFreedom: 53, democracyIndex: 5.51, genderGap: 0.66, category: "Partly Free" },
};

export function getHumanRights(iso3: string | undefined | null): HumanRights | null {
  if (!iso3) return null;
  return RIGHTS[iso3.toUpperCase()] ?? null;
}
