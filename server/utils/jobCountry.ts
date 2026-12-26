/**
 * The importer used to label every location it did not recognise as "Somalia",
 * including Gode, Dollo Ado and "Somali Regional State Of Ethiopia". These
 * helpers derive the country from the duty station when it is unambiguous.
 */
type CountryJob = { country: string; location: string; source?: string | null };

// Places are deliberately limited to names that identify one country.
const PLACES: Record<string, string[]> = {
  Ethiopia: [
    "somali regional state of ethiopia", "somali region of ethiopia", "ethiopian somali region", "ethiopia somali region",
    "somali regional state", "somali region", "gode", "jigjiga", "jijiga", "dollo ado", "dolo ado", "bokolmanyo", "melkadida",
    "kebri dahar", "kebri dehar", "kebridahar", "kebridehar", "kebribeyah", "kebri beyah", "degehabur", "degahbur", "warder", "werder",
    "filtu", "hargelle", "kelafo", "mustahil", "shilavo", "bombas", "babile", "liben zone", "fafan zone", "korahe zone", "shabelle zone",
    "afder zone", "jarar zone", "dawa zone", "addis ababa", "dire dawa", "harar", "hawassa", "mekelle", "bahir dar", "gambella", "semera",
  ],
  Kenya: [
    "nairobi", "mombasa", "kisumu", "garissa", "wajir", "mandera", "dadaab", "kakuma", "isiolo", "marsabit", "turkana", "lodwar",
    "nakuru", "eldoret", "malindi", "lamu",
  ],
  Somalia: [
    "mogadishu", "hargeisa", "hargeysa", "somaliland", "puntland", "jubbaland", "jubaland", "galmudug", "hirshabelle", "garowe", "baidoa",
    "kismayo", "galkayo", "bosaso", "beledweyne", "jowhar", "burao", "berbera", "borama", "dhusamareeb", "dollow", "beledhawa", "afgoye",
  ],
  Djibouti: ["ali sabieh", "dikhil", "tadjoura", "obock"],
};
const COUNTRIES = [
  "Somalia", "Kenya", "Ethiopia", "Djibouti", "Egypt", "South Sudan", "Sudan", "Uganda", "Tanzania", "Rwanda", "Burundi", "Eritrea", "Yemen",
];
// Moyale straddles the Ethiopia/Kenya border: only correct it if it is in neither.
const BORDER_TOWNS: Record<string, string[]> = { moyale: ["Ethiopia", "Kenya"] };

const placeCountry = new Map(Object.entries(PLACES).flatMap(([country, names]) => names.map((name) => [name, country] as const)));
const countryByName = new Map(COUNTRIES.map((country) => [country.toLowerCase(), country] as const));

// Longest first, so "South Sudan" is not also read as "Sudan".
const namePattern = (names: Iterable<string>) =>
  new RegExp(`\\b(?:${Array.from(names).sort((a, b) => b.length - a.length).join("|")})\\b`, "g");
const placePattern = namePattern(placeCountry.keys());
const countryPattern = namePattern(countryByName.keys());

const normalize = (value: string) => value.toLowerCase().replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
const countriesIn = (text: string, pattern: RegExp, lookup: Map<string, string>) =>
  Array.from(new Set((text.match(pattern) ?? []).map((name) => lookup.get(name)!)));

/**
 * Country of the duty station. A specific place wins over a country name
 * ("Gode, Somalia" is in Ethiopia); anything ambiguous keeps the stored value.
 */
export function resolveJobCountry(job: CountryJob): string {
  // ReliefWeb supplies structured country tags, and one advert may cover several
  // countries: a job tagged Jordan and Kenya is correctly listed under Kenya.
  if (job.source?.toLowerCase() === "reliefweb") return job.country;

  const location = normalize(job.location || "");
  const places = countriesIn(location, placePattern, placeCountry);
  const matches = places.length ? places : countriesIn(location, countryPattern, countryByName);

  if (!matches.length) {
    const allowed = BORDER_TOWNS[location.split(",")[0].trim()];
    return allowed && !allowed.includes(job.country) ? allowed[0] : job.country;
  }
  if (matches.length > 1) return job.country;
  // Keep a poster's own "Somaliland" label.
  if (matches[0] === "Somalia" && normalize(job.country) === "somaliland") return job.country;
  return matches[0];
}

/** Country shown and filtered on landing pages; region-wide posts belong to none. */
export const landingCountry = (job: CountryJob): string =>
  job.source?.toLowerCase() !== "reliefweb" && /^(east(ern)?|horn of) africa$/.test(normalize(job.location || ""))
    ? "East Africa"
    : resolveJobCountry(job);
