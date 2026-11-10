// Major intergovernmental alliances and organizations by ISO3.
const NATO = new Set(["ALB","BEL","BGR","CAN","HRV","CZE","DNK","EST","FIN","FRA","DEU","GRC","HUN","ISL","ITA","LVA","LTU","LUX","MNE","NLD","MKD","NOR","POL","PRT","ROU","SVK","SVN","ESP","SWE","TUR","GBR","USA"]);
const NATO_CANDIDATES = new Set(["BIH","UKR","GEO"]);
const EU = new Set(["AUT","BEL","BGR","HRV","CYP","CZE","DNK","EST","FIN","FRA","DEU","GRC","HUN","IRL","ITA","LVA","LTU","LUX","MLT","NLD","POL","PRT","ROU","SVK","SVN","ESP","SWE"]);
const EU_CANDIDATES = new Set(["ALB","BIH","MDA","MNE","MKD","SRB","TUR","UKR","GEO"]);
const G7 = new Set(["CAN","FRA","DEU","ITA","JPN","GBR","USA"]);
const G20 = new Set(["ARG","AUS","BRA","CAN","CHN","FRA","DEU","IND","IDN","ITA","JPN","MEX","RUS","SAU","ZAF","KOR","TUR","GBR","USA"]);
const BRICS = new Set(["BRA","RUS","IND","CHN","ZAF","IRN","EGY","ETH","ARE","SAU"]);
const ASEAN = new Set(["BRN","KHM","IDN","LAO","MYS","MMR","PHL","SGP","THA","VNM"]);
const OPEC = new Set(["DZA","AGO","COG","GNQ","GAB","IRN","IRQ","KWT","LBY","NGA","SAU","ARE","VEN"]);
const AU = new Set(["DZA","AGO","BEN","BWA","BFA","BDI","CPV","CMR","CAF","TCD","COM","COG","COD","CIV","DJI","EGY","GNQ","ERI","SWZ","ETH","GAB","GMB","GHA","GIN","GNB","KEN","LSO","LBR","LBY","MDG","MWI","MLI","MRT","MUS","MAR","MOZ","NAM","NER","NGA","RWA","STP","SEN","SYC","SLE","SOM","ZAF","SSD","SDN","TZA","TGO","TUN","UGA","ZMB","ZWE"]);
const ARAB_LEAGUE = new Set(["DZA","BHR","COM","DJI","EGY","IRQ","JOR","KWT","LBN","LBY","MRT","MAR","OMN","PSE","QAT","SAU","SOM","SDN","SYR","TUN","ARE","YEM"]);

export function getAlliances(iso3: string): string[] {
  const out: string[] = [];
  const i = iso3.toUpperCase();
  if (NATO.has(i)) out.push("NATO");
  else if (NATO_CANDIDATES.has(i)) out.push("NATO (candidate)");
  if (EU.has(i)) out.push("UE");
  else if (EU_CANDIDATES.has(i)) out.push("UE (candidate)");
  if (G7.has(i)) out.push("G7");
  if (G20.has(i)) out.push("G20");
  if (BRICS.has(i)) out.push("BRICS");
  if (ASEAN.has(i)) out.push("ASEAN");
  if (AU.has(i)) out.push("African Union");
  if (ARAB_LEAGUE.has(i)) out.push("Arab League");
  if (OPEC.has(i)) out.push("OPEC");
  return out;
}
