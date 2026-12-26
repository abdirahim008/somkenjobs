/**
 * Isolated regression tests for landing HTML and route-specific API payloads.
 * Uses synthetic data only; never reads from or writes to a production DB.
 * Run: npm run test:landing
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import express from "express";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Job } from "../shared/schema";
import { generateJobSlug } from "../shared/utils";
import { createLandingData, getLandingFilter, LANDING_JOB_LIMIT } from "../shared/jobLanding";
import { classifyEmployer } from "../server/utils/employerClassification";
import { landingCountry, resolveJobCountry } from "../server/utils/jobCountry";

process.env.NODE_ENV = "production";
process.env.VERCEL = "1";
process.env.ENABLE_DATABASE_SEED = "false";
process.env.ENABLE_LEGACY_JOB_FETCHERS = "false";
process.env.DATABASE_URL = "postgresql://fixture:fixture@127.0.0.1:9/unused";
process.env.JWT_SECRET = "fixture-only-not-production";
process.env.GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON = "";
process.env.SENDGRID_API_KEY = "";

function job(id: number, patch: Partial<Job> = {}): Job {
  return {
    id, title: `Somalia fixture job ${id}`, organization: "Fixture Employer",
    country: "Somalia", location: "Mogadishu", description: "Synthetic humanitarian field job",
    url: "https://example.invalid/fixture", source: "fixture", status: "published",
    type: "job", visibility: "public", privateToken: null,
    externalId: `fixture-${id}`, datePosted: new Date(2040, 0, 1),
    deadline: new Date(2100, 0, 1), createdAt: new Date(2040, 0, 1),
    jobNumber: null, sector: "Health", howToApply: null, experience: null,
    qualifications: null, responsibilities: null, bodyHtml: "<p>fixture</p>",
    createdBy: null, attachmentUrl: null,
    ...patch,
  };
}

const fixtures: Job[] = [
  job(1, { title: "Health Officer $& </script>", organization: "UNICEF", description: "United Nations role" }),
  job(2, { title: "Survey Engineer", organization: "Fixture Builder", location: "Hargeisa", sector: "Engineering", description: "Road construction role" }),
  ...Array.from({ length: 23 }, (_, i) => job(i + 3)),
  job(101, { title: "PRIVATE FIXTURE", visibility: "private", privateToken: "private-token-fixture" }),
  job(102, { title: "DRAFT FIXTURE", status: "draft" }),
  job(103, { title: "EXPIRED FIXTURE", deadline: new Date(2000, 0, 1) }),
  job(104, { title: "TENDER FIXTURE", type: "tender" }),
  job(105, { title: "KENYA FIXTURE", country: "Kenya", location: "Nairobi", organization: "UNICEF" }),
  // Every fixture description says "humanitarian", so keyword matching would list them all.
  job(107, { organization: "Save The Childrens International" }),
  job(108, { organization: "CTG Global", description: "NGO and UN partner, UNICEF programme" }),
  job(109, { organization: "World Food Programme (WFP)", location: "Gode" }),
  job(110, { organization: "Danish Refugee Council (DRC)", location: "Somali Regional State Of Ethiopia" }),
  job(106, { title: "STALE UNDATED FIXTURE", datePosted: new Date(2000, 0, 1), deadline: null }),
];

let server: Server;
let base: string;
let landingCalls = 0;
before(async () => {
  const { MemStorage, storage } = await import("../server/storage");
  const { registerRoutes } = await import("../server/routes");
  // Force all job data to the isolated fixtures and disable implicit seed/fetch.
  const mem = new MemStorage();
  mem.getAllJobs = async () => fixtures;
  storage.getLandingJobs = async (filter) => {
    landingCalls++;
    return mem.getLandingJobs(filter);
  };
  storage.getJobById = async id => fixtures.find(item => item.id === id && item.visibility !== "private");
  storage.getPublicJobSitemapEntries = async () => fixtures;
  const app = express();
  server = await registerRoutes(app);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(async () => {
  if (server) await new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
});

test("public snapshot is bounded and explicitly excludes full/private fields", () => {
  const data = createLandingData("/jobs/country/somalia", fixtures.slice(0, 25));
  assert.equal(data.totalJobs, 25);
  assert.equal(data.jobs.length, LANDING_JOB_LIMIT);
  assert.equal(data.organizations, 3);
  assert(!("description" in data.jobs[0]));
  assert(!("bodyHtml" in data.jobs[0]));
  assert(!("privateToken" in data.jobs[0]));
  assert.equal(getLandingFilter("/jobs/country/uganda"), undefined);
});

test("SSR and API use identical counts and card rows; metadata is canonical", async () => {
  const routes = [
    ["/jobs/country/somalia", 27], ["/jobs/country/ethiopia", 2], ["/jobs/city/hargeisa", 1],
    ["/ngo-jobs/somalia", 1], ["/ngo-jobs", 2], ["/un-jobs", 3], ["/un-jobs/somalia", 1],
    ["/jobs/sector/engineering", 1], ["/un-jobs/kenya", 1],
    ["/jobs/country/djibouti", 0],
  ] as const;
  for (const [path, expected] of routes) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert(html.includes(`rel="canonical" href="https://somkenjobs.com${path}"`), path);
    assert(html.includes("Latest openings"));
    assert(html.includes(`hreflang="en" href="https://somkenjobs.com${path}"`));
    assert(html.includes("CollectionPage"));
    assert(html.includes("BreadcrumbList"));
    const match = html.match(/<script id="landing-jobs-data" type="application\/json">([^<]*)<\/script>/);
    assert(match, path);
    const { generatedAt, ...snapshot } = JSON.parse(match[1]);
    assert(Number.isFinite(generatedAt));
    const apiResponse = await fetch(base + "/api/jobs/landing?path=" + encodeURIComponent(path));
    assert.equal(apiResponse.status, 200, path);
    assert.equal(apiResponse.headers.get("cache-control"), "no-store");
    const data = await apiResponse.json();
    assert.deepEqual(data, snapshot);
    assert.equal(data.totalJobs, expected, path);
    assert.equal(data.jobs.length, Math.min(expected, LANDING_JOB_LIMIT), path);
    if (expected) assert(html.indexOf("Latest openings") < html.indexOf("<article"));
    assert(!/PRIVATE FIXTURE|DRAFT FIXTURE|EXPIRED FIXTURE|TENDER FIXTURE|STALE UNDATED FIXTURE|private-token-fixture/.test(html));
    assert(!/privateToken|bodyHtml|"description":/.test(match[1]));
  }
});

test("unsupported routes do not fall back to unrelated listings; aliases permanently redirect", async () => {
  const before = landingCalls;
  const bad = await fetch(base + "/api/jobs/landing?path=/jobs/country/uganda");
  assert.equal(bad.status, 404);
  assert.equal(landingCalls, before);
  assert.equal((await fetch(base + "/jobs/country/uganda")).status, 404);
  for (const path of ["/jobs-in-somalia", "/jobs/somalia", "/jobs/country/SOMALIA", "/jobs/country/somalia/"]) {
    const response = await fetch(base + path, { redirect: "manual", headers: { "User-Agent": "Googlebot" } });
    assert.equal(response.status, 301, path);
    assert.equal(response.headers.get("location"), "/jobs/country/somalia");
  }
});

test("public job detail structured data is retained while private/expired jobs remain excluded", async () => {
  const live = await fetch(base + "/jobs/" + generateJobSlug(fixtures[0].title, 1), { headers: { "User-Agent": "Googlebot" } });
  assert.equal(live.status, 200);
  const html = await live.text();
  assert(html.includes("JobPosting"));
  assert(html.includes('href="/jobs/country/somalia"'));
  const expired = await fetch(base + "/jobs/" + generateJobSlug("EXPIRED FIXTURE", 103), { headers: { "User-Agent": "Googlebot" } });
  const expiredHtml = await expired.text();
  assert(!/"@type"\s*:\s*"JobPosting"/.test(expiredHtml));
  assert(/noindex/.test(expiredHtml));
  assert.equal((await fetch(base + "/jobs/" + generateJobSlug("PRIVATE FIXTURE", 101), { headers: { "User-Agent": "Googlebot" } })).status, 404);
});

test("employers are classified by reviewed name and alias, never by loose keywords", () => {
  const cases = {
    un: ["UNICEF", "UNWOMEN", "UN Women", "World Food Programme (WFP)", "Food And Agriculture Organization (FAO)", "International Organization for Migration",
      "United Nations Human Rights (UNOHCHR)", "Resident Coordinator System (UNRCS)", "UN High Commissioner for Refugees", "UNVolunteers", "UNSOS"],
    ngo: ["Save The Childrens International", "Medecins Sans Frontieres (MSF)", "Médecins Sans Frontières", "SRCS", "WARDI Relief &amp; Development Initiatives",
      "Partnership For Pastoralists Development Association [PAPDA]", "Africa’s Voices Foundation", "NORWEGIAN REFUGEE COUNCIL", "Prosper Global"],
    commercial: ["CTG Global", "DAI Global", "Dahabshiil Group", "Pharo Ventures", "Somalijobs Recruitment Service"],
    intergovernmental: ["African Union", "World Bank", "IGAD"],
    government: ["Federal Government Of Somalia", "GIZ"],
  };
  for (const [type, names] of Object.entries(cases)) for (const name of names) assert.equal(classifyEmployer(name), type, name);
  for (const name of ["", "United Nations Association", "Humanitarian Trading Company", "UNICEF Supplies Ltd", "Whole Foods Relief"]) {
    assert.equal(classifyEmployer(name), undefined, name);
  }
});

test("country follows the duty station when it is unambiguous", () => {
  const cases: Array<[string, string, string, string?]> = [
    ["Gode", "Somalia", "Ethiopia"], ["Gode, Somalia", "Somalia", "Ethiopia"], ["Dollo Ado", "Somalia", "Ethiopia"],
    ["Somali Regional State Of Ethiopia", "Somalia", "Ethiopia"], ["Jigjiga, Somali Region", "Somalia", "Ethiopia"],
    ["Moyale", "Somalia", "Ethiopia"], ["Moyale", "Kenya", "Kenya"], ["Dadaab", "Somalia", "Kenya"], ["South Sudan", "Somalia", "South Sudan"],
    // Somali towns and labels that only look similar stay where they are.
    ["Dollow", "Somalia", "Somalia"], ["Wajale", "Somalia", "Somalia"], ["Somaliland", "Somalia", "Somalia"], ["Hargeysa", "Somaliland", "Somaliland"],
    ["Somalia/Kenya", "Somalia", "Somalia"], ["Mogadishu/Nairobi", "Somalia", "Somalia"], ["Multiple Locations", "Somalia", "Somalia"],
    // ReliefWeb's own country tags are kept: these adverts cover several countries.
    ["Ethiopia", "Kenya", "Kenya", "reliefweb"], ["Nairobi, Somalia", "Somalia", "Somalia", "reliefweb"],
  ];
  for (const [location, country, expected, source] of cases) {
    assert.equal(resolveJobCountry({ location, country, source }), expected, location);
  }
  assert.equal(landingCountry({ location: "East Africa", country: "Somalia" }), "East Africa");
});
