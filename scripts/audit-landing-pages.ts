/**
 * Checks every landing page of a running site against its real vacancies.
 * Read-only: uses public pages and the public jobs API.
 *
 *   npm run audit:landing                               # live site
 *   npm run audit:landing -- https://preview.example    # a preview or local server
 *
 * Fails if a page's server-rendered data and API differ, or if a page lists a
 * job from the wrong country or employer type. Also prints employers that have
 * current jobs but are not in server/utils/employerClassification.ts yet.
 */
import type { Job } from "../shared/schema";
import { getLandingFilter, landingCities, landingCountries, landingSectors, organizationLandingCountries, type LandingJobsData } from "../shared/jobLanding";
import { isGoogleIndexableJob } from "../server/utils/googleJobs";
import { classifyEmployer } from "../server/utils/employerClassification";
import { landingCountry } from "../server/utils/jobCountry";

const base = (process.argv[2] || "https://somkenjobs.com").replace(/\/$/, "");
const get = async (path: string) => {
  const response = await fetch(base + path, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (compatible; landing-audit)" } });
  if (response.status !== 200) throw new Error(`${path} returned ${response.status}`);
  return response;
};

const paths = [
  ...landingCountries.map((value) => `/jobs/country/${value}`),
  ...landingCities.map((value) => `/jobs/city/${value}`),
  ...landingSectors.map((value) => `/jobs/sector/${value}`),
  ...["/ngo-jobs", "/un-jobs"].flatMap((path) => [path, ...organizationLandingCountries.map((value) => `${path}/${value}`)]),
];

const allJobs = ((await (await get("/api/jobs")).json()) as { jobs: Job[] }).jobs.filter((job) => isGoogleIndexableJob(job));
let failures = 0;
console.log(`${base}: ${allJobs.length} current public vacancies\n`);

for (const path of paths) {
  const problems: string[] = [];
  const html = await (await get(path)).text();
  const snapshot = html.match(/<script id="landing-jobs-data" type="application\/json">([^<]*)<\/script>/);
  const api = (await (await get(`/api/jobs/landing?path=${encodeURIComponent(path)}`)).json()) as LandingJobsData;
  if (!snapshot) problems.push("no server-rendered job data");
  else {
    const { generatedAt: _generatedAt, ...rendered } = JSON.parse(snapshot[1]);
    if (JSON.stringify(rendered) !== JSON.stringify(api)) problems.push(`server-rendered data (${rendered.totalJobs}) differs from the API (${api.totalJobs})`);
  }
  if (!html.includes(`rel="canonical" href="https://somkenjobs.com${path}"`)) problems.push("canonical URL changed");
  if (!html.includes(`${api.totalJobs} current listings`)) problems.push("visible count differs from the API");

  const filter = getLandingFilter(path)!;
  if (filter.kind === "country" || filter.kind === "organization") {
    const expected = allJobs.filter((job) =>
      (!filter.country || landingCountry(job).toLowerCase() === filter.country)
      && (filter.kind === "country" || classifyEmployer(job.organization) === filter.employerType));
    const expectedIds = new Set(expected.map((job) => job.id));
    if (api.totalJobs !== expected.length) problems.push(`expected ${expected.length} jobs`);
    for (const job of api.jobs) {
      if (!expectedIds.has(job.id)) problems.push(`wrong job: ${job.id} ${job.organization} (${job.location}, ${job.country})`);
    }
  }
  failures += problems.length;
  console.log(`${problems.length ? "FAIL" : "ok  "} ${path}: ${api.totalJobs} jobs, ${api.organizations} employers`);
  for (const problem of problems) console.log(`     - ${problem}`);
}

const unlisted = new Map<string, number>();
for (const job of allJobs) {
  if (!classifyEmployer(job.organization)) unlisted.set(job.organization.trim(), (unlisted.get(job.organization.trim()) ?? 0) + 1);
}
console.log(`\nEmployers to review (${unlisted.size}): not on the NGO or UN pages until classified`);
for (const [name, count] of Array.from(unlisted).sort((a, b) => b[1] - a[1])) console.log(`  ${count} × ${name}`);
if (failures) {
  console.error(`\n${failures} problem(s) found`);
  process.exitCode = 1;
}
