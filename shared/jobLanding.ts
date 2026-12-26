import type { Job } from "./schema";

export const landingCountries = ["kenya", "somalia", "djibouti", "ethiopia"] as const;
export const landingCities = ["mogadishu", "nairobi", "hargeisa", "baidoa"] as const;
export const landingSectors = ["engineering", "health", "education", "protection", "wash", "food-security", "logistics", "emergency-response"] as const;
export const organizationLandingCountries = ["somalia", "kenya", "djibouti"] as const;
export const LANDING_JOB_LIMIT = 20;

// Only public card fields; do not serialize complete job descriptions, rich HTML,
// private tokens or employer/admin-only fields into public landing pages.
export type LandingJob = Pick<Job, "id" | "title" | "organization" | "country" | "location" | "datePosted" | "deadline" | "sector" | "type">;
export type LandingJobsData = {
  path: string;
  jobs: LandingJob[];
  totalJobs: number;
  organizations: number;
  countries: string[];
};

export type LandingFilter =
  | { kind: "country"; country: string }
  | { kind: "city"; city: string }
  | { kind: "sector"; terms: string[] }
  | { kind: "organization"; country?: string; terms: string[] };

export function getLandingFilter(path: string): LandingFilter | undefined {
  const parts = path.split("/").slice(1);
  const [first, second, third] = parts;
  if (first === "jobs" && parts.length === 3) {
    if (second === "country" && landingCountries.some((value) => value === third)) {
      return { kind: "country", country: third };
    }
    if (second === "city" && landingCities.some((value) => value === third)) {
      return { kind: "city", city: third };
    }
    if (second === "sector" && landingSectors.some((value) => value === third)) {
      return {
        kind: "sector",
        terms: third === "engineering"
          ? ["engineer", "engineering", "civil works", "infrastructure", "construction", "technical expert"]
          : [third.replace("-", " ")],
      };
    }
  }
  if ((first === "ngo-jobs" || first === "un-jobs") && (parts.length === 1 || (
    parts.length === 2 && organizationLandingCountries.some((value) => value === second)
  ))) {
    // Maintain the existing editorial definitions across SSR and the browser.
    const terms = first === "ngo-jobs"
      ? ["ngo", "non-government", "non government", "humanitarian", "relief", "development", "un ", "unhcr", "unicef", "wfp", "who"]
      : ["un ", "un-", "unicef", "unhcr", "undp", "unops", "wfp", "who", "iom", "un women", "unfpa", "un-habitat", "un habitat", "unon", "unsos"];
    return { kind: "organization", country: second, terms };
  }
}

export function createLandingData(path: string, jobs: LandingJob[]): LandingJobsData {
  // Explicit field projection is a defense in depth if a caller passes wider rows.
  return {
    path,
    totalJobs: jobs.length,
    organizations: new Set(jobs.map((job) => job.organization)).size,
    countries: Array.from(new Set(jobs.map((job) => job.country))).slice(0, 5),
    jobs: jobs.slice(0, LANDING_JOB_LIMIT).map(({ id, title, organization, country, location, datePosted, deadline, sector, type }) =>
      ({ id, title, organization, country, location, datePosted, deadline, sector, type })),
  };
}

export function countryLandingPath(country: string): string | undefined {
  const key = country.trim().toLowerCase();
  return landingCountries.some((value) => value === key) ? `/jobs/country/${key}` : undefined;
}
