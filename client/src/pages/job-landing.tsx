import React, { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useRoute } from "wouter";
import { Briefcase, Building2, MapPin, Search } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import JobCard from "@/components/JobCard";
import SEOHead from "@/components/SEOHead";
import SahanAd from "@/components/SahanAd";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type LandingJobsData } from "@shared/jobLanding";
import { generateJobSlug } from "@shared/utils";

type LandingKind = "country" | "city" | "ngo" | "ngo-country" | "un" | "un-country" | "sector";

type LandingConfig = {
  kind: LandingKind;
  title: string;
  h1: string;
  description: string;
  canonicalUrl: string;
  query: Record<string, string | string[]>;
  contentTitle: string;
  contentBody: string;
  relatedLinks: Array<{ label: string; href: string }>;
  faqs: Array<{ question: string; answer: string }>;
};

const countryNames: Record<string, string> = {
  kenya: "Kenya",
  somalia: "Somalia",
  djibouti: "Djibouti",
  ethiopia: "Ethiopia",
};

const sectorNames: Record<string, string> = {
  engineering: "Engineering",
  health: "Health",
  education: "Education",
  protection: "Protection",
  wash: "WASH",
  "food-security": "Food Security",
  logistics: "Logistics",
  "emergency-response": "Emergency Response",
};

const cityInfo: Record<string, { name: string; country: string }> = {
  mogadishu: {
    name: "Mogadishu",
    country: "Somalia",
  },
  nairobi: {
    name: "Nairobi",
    country: "Kenya",
  },
  hargeisa: {
    name: "Hargeisa",
    country: "Somalia",
  },
  baidoa: {
    name: "Baidoa",
    country: "Somalia",
  },
};

function useLandingConfig(): LandingConfig | undefined {
  const [, countryRoute] = useRoute("/jobs/country/:country");
  const [, cityRoute] = useRoute("/jobs/city/:city");
  const [, sectorRoute] = useRoute("/jobs/sector/:sector");
  const [ngoSomaliaMatch] = useRoute("/ngo-jobs/somalia");
  const [ngoKenyaMatch] = useRoute("/ngo-jobs/kenya");
  const [ngoDjiboutiMatch] = useRoute("/ngo-jobs/djibouti");
  const [ngoMatch] = useRoute("/ngo-jobs");
  const [unSomaliaMatch] = useRoute("/un-jobs/somalia");
  const [unKenyaMatch] = useRoute("/un-jobs/kenya");
  const [unDjiboutiMatch] = useRoute("/un-jobs/djibouti");
  const [unMatch] = useRoute("/un-jobs");

  if (countryRoute?.country && countryNames[countryRoute.country.toLowerCase()]) {
    return countryConfig(countryRoute.country.toLowerCase());
  }

  if (cityRoute?.city && cityInfo[cityRoute.city.toLowerCase()]) {
    return cityConfig(cityRoute.city.toLowerCase());
  }

  if (sectorRoute?.sector && sectorNames[sectorRoute.sector.toLowerCase()]) {
    return sectorConfig(sectorRoute.sector.toLowerCase());
  }

  if (ngoSomaliaMatch) {
    return ngoSomaliaConfig();
  }

  if (ngoKenyaMatch) {
    return ngoCountryConfig("kenya");
  }

  if (ngoDjiboutiMatch) {
    return ngoCountryConfig("djibouti");
  }

  if (unSomaliaMatch) {
    return unCountryConfig("somalia");
  }

  if (unKenyaMatch) {
    return unCountryConfig("kenya");
  }

  if (unDjiboutiMatch) {
    return unCountryConfig("djibouti");
  }

  if (unMatch) {
    return unConfig();
  }

  if (ngoMatch) {
    return ngoConfig();
  }

  return undefined;
}

function cityConfig(cityKey: string): LandingConfig {
  const city = cityInfo[cityKey];
  const h1 = `Jobs in ${city.name}`;
  return {
    kind: "city",
    title: `Jobs in ${city.name} | NGO, UN & Professional Jobs`,
    h1,
    description: `Find current jobs in ${city.name}, ${city.country}, including NGO, UN, humanitarian, development, public-service, and professional vacancies.`,
    canonicalUrl: `https://somkenjobs.com/jobs/city/${cityKey}`,
    query: { country: city.country, search: city.name },
    contentTitle: `Current jobs in ${city.name}`,
    contentBody: `${city.name} is an important employment center for job seekers looking for NGO, UN, humanitarian, development, public-service, and private-sector opportunities. Somken Jobs collects current openings and links each listing to a full job page with employer, location, deadline, and application details.`,
    relatedLinks: [
      { label: `Jobs in ${city.country}`, href: `/jobs/country/${city.country.toLowerCase()}` },
      { label: city.country === "Somalia" ? "NGO Jobs in Somalia" : "NGO Jobs", href: city.country === "Somalia" ? "/ngo-jobs/somalia" : "/ngo-jobs" },
      { label: city.country === "Somalia" ? "UN Jobs in Somalia" : "UN Jobs", href: city.country === "Somalia" ? "/un-jobs/somalia" : "/un-jobs" },
      { label: "Jobs in Hargeisa", href: "/jobs/city/hargeisa" },
      { label: "Jobs in Baidoa", href: "/jobs/city/baidoa" },
      { label: "Jobs in Mogadishu", href: "/jobs/city/mogadishu" },
      { label: "Jobs in Nairobi", href: "/jobs/city/nairobi" },
      { label: "All Jobs", href: "/jobs" },
    ],
    ...buildGuideContent(h1, city.country),
  };
}

function countryConfig(countryKey: string, canonicalPath = `/jobs/country/${countryKey}`): LandingConfig {
  const country = countryNames[countryKey];
  const h1 = `Jobs in ${country}`;
  // Broad country landing page. NGO/UN keywords are deliberately owned by the
  // /ngo-jobs/<country> and /un-jobs/<country> pages to avoid cannibalising them
  // — this page targets the general "jobs in <country>" intent. Keep this SEO
  // config in sync with the SSR handler in server/routes.ts.
  return {
    kind: "country",
    title: `Jobs in ${country} | Current Vacancies & Openings | Somken Jobs`,
    h1,
    description: `Browse current job vacancies in ${country} across health, education, engineering, WASH, logistics, finance, and professional roles. Each listing includes application details.`,
    canonicalUrl: `https://somkenjobs.com${canonicalPath}`,
    query: { country },
    contentTitle: `Find current jobs in ${country}`,
    contentBody: `${country} job seekers use Somken Jobs to find current vacancies across health, protection, education, engineering, logistics, WASH, finance, and professional roles. Listings are refreshed from trusted job sources and employer posts, with each opening linking to a detailed job page and official application instructions where available. Use the related links to browse NGO- and UN-specific openings.`,
    relatedLinks: [
      ...(countryKey === "somalia" || countryKey === "kenya" || countryKey === "djibouti" ? [
        { label: `NGO Jobs in ${country}`, href: `/ngo-jobs/${countryKey}` },
        { label: `UN Jobs in ${country}`, href: `/un-jobs/${countryKey}` },
      ] : [{ label: "NGO Jobs", href: "/ngo-jobs" }, { label: "UN Jobs", href: "/un-jobs" }]),
      ...(countryKey === "kenya" ? [{ label: "Jobs in Nairobi", href: "/jobs/city/nairobi" }] : []),
      { label: "Jobs in Mogadishu", href: "/jobs/city/mogadishu" },
      { label: "Jobs in Hargeisa", href: "/jobs/city/hargeisa" },
      { label: "Jobs in Baidoa", href: "/jobs/city/baidoa" },
      { label: "Jobs in Kenya", href: "/jobs/country/kenya" },
      { label: "Jobs in Djibouti", href: "/jobs/country/djibouti" },
      { label: "Engineering Jobs", href: "/jobs/sector/engineering" },
    ],
    ...buildGuideContent(h1, country),
  };
}

function sectorConfig(sectorKey: string): LandingConfig {
  const sector = sectorNames[sectorKey];
  const isEngineering = sectorKey === "engineering";
  const h1 = isEngineering ? "Engineering Jobs in Somalia and East Africa" : `${sector} Jobs in East Africa`;
  return {
    kind: "sector",
    title: isEngineering ? "Engineering Jobs in Somalia & East Africa | Somken Jobs" : `${sector} Jobs in East Africa | NGO Jobs | Somken Jobs`,
    h1,
    description: isEngineering
      ? "Browse current engineering jobs in Somalia and East Africa, including civil, infrastructure, WASH, construction, and project engineering vacancies."
      : `Browse current ${sector.toLowerCase()} jobs with NGOs, UN agencies, and development organizations across Somalia, Kenya, and East Africa.`,
    canonicalUrl: `https://somkenjobs.com/jobs/sector/${sectorKey}`,
    query: isEngineering ? { search: "engineer" } : { sector },
    contentTitle: `${sector} roles with humanitarian and development organizations`,
    contentBody: isEngineering
      ? "This page collects engineering opportunities across Somalia, Kenya, Djibouti, and neighboring East African countries. It is useful for civil engineers, infrastructure specialists, WASH engineers, construction supervisors, project engineers, and technical consultants comparing deadlines, employers, and locations."
      : `This page collects active ${sector.toLowerCase()} opportunities across Somalia, Kenya, and neighboring East African countries. Use it to compare employers, locations, deadlines, and sectors before opening the full job page for application details.`,
    relatedLinks: [
      { label: "Jobs in Somalia", href: "/jobs/country/somalia" },
      { label: "Jobs in Hargeisa", href: "/jobs/city/hargeisa" },
      { label: "Jobs in Baidoa", href: "/jobs/city/baidoa" },
      { label: "Jobs in Kenya", href: "/jobs/country/kenya" },
      { label: "NGO Jobs", href: "/ngo-jobs" },
      { label: "Education Jobs", href: "/jobs/sector/education" },
      { label: "WASH Jobs", href: "/jobs/sector/wash" },
      { label: "Logistics Jobs", href: "/jobs/sector/logistics" },
    ],
    ...buildGuideContent(h1, "East Africa"),
  };
}

function ngoConfig(): LandingConfig {
  return {
    kind: "ngo",
    title: "NGO Jobs in Somalia & Kenya | Humanitarian Careers",
    h1: "NGO Jobs in Somalia, Kenya, and East Africa",
    description: "Find NGO jobs, humanitarian vacancies, UN roles, and development careers across Somalia, Kenya, and East Africa. Updated with current openings from trusted sources.",
    canonicalUrl: "https://somkenjobs.com/ngo-jobs",
    query: { search: "NGO" },
    contentTitle: "Current NGO jobs and humanitarian careers",
    contentBody: "Somken Jobs helps candidates discover NGO jobs across Somalia, Kenya, and the wider East Africa region. The listings include humanitarian program roles, field operations, protection, health, WASH, education, logistics, grants, monitoring and evaluation, and coordination positions from international and local organizations.",
    relatedLinks: [
      { label: "NGO Jobs in Somalia", href: "/ngo-jobs/somalia" },
      { label: "NGO Jobs in Kenya", href: "/ngo-jobs/kenya" },
      { label: "NGO Jobs in Djibouti", href: "/ngo-jobs/djibouti" },
      { label: "Jobs in Somalia", href: "/jobs/country/somalia" },
      { label: "Jobs in Hargeisa", href: "/jobs/city/hargeisa" },
      { label: "Jobs in Kenya", href: "/jobs/country/kenya" },
      { label: "Health Jobs", href: "/jobs/sector/health" },
      { label: "Protection Jobs", href: "/jobs/sector/protection" },
      { label: "All Jobs", href: "/jobs" },
    ],
    ...buildGuideContent("NGO Jobs in Somalia, Kenya, and East Africa", "East Africa"),
  };
}

function ngoSomaliaConfig(): LandingConfig {
  return ngoCountryConfig("somalia");
}

function ngoKenyaConfig(): LandingConfig {
  return ngoCountryConfig("kenya");
}

function ngoCountryConfig(countryKey: "somalia" | "kenya" | "djibouti"): LandingConfig {
  const country = countryNames[countryKey];
  const isSomalia = countryKey === "somalia";
  const isKenya = countryKey === "kenya";
  const cityExamples = isSomalia ? "Mogadishu, Hargeisa, Kismayo, Baidoa, and field locations" : countryKey === "kenya" ? "Nairobi and regional field locations" : "Djibouti City and field locations";
  const localCityLink = isSomalia
    ? { label: "Jobs in Hargeisa", href: "/jobs/city/hargeisa" }
    : isKenya
      ? { label: "Jobs in Nairobi", href: "/jobs/city/nairobi" }
      : { label: "Jobs in Somalia", href: "/jobs/country/somalia" };
  return {
    kind: "ngo-country",
    title: `NGO Jobs in ${country} | Humanitarian & Development Jobs`,
    h1: `NGO Jobs in ${country}`,
    description: `Find current NGO jobs in ${country}, including humanitarian vacancies, development jobs, nonprofit opportunities, UN partner roles, and field positions.`,
    canonicalUrl: `https://somkenjobs.com/ngo-jobs/${countryKey}`,
    query: { country, search: "NGO" },
    contentTitle: `${country} NGO vacancies and humanitarian roles`,
    contentBody: `This page focuses on NGO and humanitarian jobs in ${country}, including ${cityExamples}. Job seekers can browse current program, operations, grants, health, education, protection, logistics, WASH, monitoring, and evaluation openings from international NGOs, local NGOs, UN partners, and development organizations.`,
    relatedLinks: [
      { label: `Jobs in ${country}`, href: `/jobs/country/${countryKey}` },
      { label: `UN Jobs in ${country}`, href: `/un-jobs/${countryKey}` },
      localCityLink,
      { label: "NGO Jobs in Somalia", href: "/ngo-jobs/somalia" },
      { label: "Health Jobs", href: "/jobs/sector/health" },
      { label: "Engineering Jobs", href: "/jobs/sector/engineering" },
      { label: "All Jobs", href: "/jobs" },
    ],
    ...buildGuideContent(`NGO Jobs in ${country}`, country),
  };
}

function unConfig(): LandingConfig {
  return {
    kind: "un",
    title: "UN Jobs in Somalia, Kenya & East Africa",
    h1: "UN Jobs in Somalia, Kenya, and East Africa",
    description: "Find current UN jobs and United Nations vacancies across Somalia, Kenya, and East Africa, including roles with UNICEF, UNHCR, UNDP, WFP, WHO, IOM, and UNOPS.",
    canonicalUrl: "https://somkenjobs.com/un-jobs",
    query: { search: "UN" },
    contentTitle: "Current United Nations jobs and vacancies",
    contentBody: "Somken Jobs helps candidates discover UN vacancies and United Nations-related roles across Somalia, Kenya, and East Africa. Listings may include opportunities with UNICEF, UNHCR, UNDP, WFP, WHO, IOM, UNOPS, UN-Habitat, and other agencies or partner programs.",
    relatedLinks: [
      { label: "UN Jobs in Somalia", href: "/un-jobs/somalia" },
      { label: "UN Jobs in Kenya", href: "/un-jobs/kenya" },
      { label: "UN Jobs in Djibouti", href: "/un-jobs/djibouti" },
      { label: "Jobs in Mogadishu", href: "/jobs/city/mogadishu" },
      { label: "Jobs in Hargeisa", href: "/jobs/city/hargeisa" },
      { label: "Jobs in Nairobi", href: "/jobs/city/nairobi" },
      { label: "NGO Jobs", href: "/ngo-jobs" },
      { label: "All Jobs", href: "/jobs" },
    ],
    ...buildGuideContent("UN Jobs in Somalia, Kenya, and East Africa", "East Africa"),
  };
}

function unCountryConfig(countryKey: "somalia" | "kenya" | "djibouti"): LandingConfig {
  const country = countryNames[countryKey];
  const isKenya = countryKey === "kenya";
  const isDjibouti = countryKey === "djibouti";
  const localCityLink = isKenya
    ? { label: "Jobs in Nairobi", href: "/jobs/city/nairobi" }
    : isDjibouti
      ? { label: "Jobs in Somalia", href: "/jobs/country/somalia" }
      : { label: "Jobs in Mogadishu", href: "/jobs/city/mogadishu" };
  return {
    kind: "un-country",
    title: `UN Jobs in ${country} | United Nations Vacancies`,
    h1: `UN Jobs in ${country}`,
    description: isKenya
      ? "Find current UN jobs in Kenya, including United Nations vacancies in Nairobi and regional East Africa roles with UN agencies."
      : isDjibouti
        ? "Find current UN jobs in Djibouti, including United Nations vacancies, humanitarian roles, and regional Horn of Africa opportunities."
        : "Find current UN jobs in Somalia, including United Nations vacancies in Mogadishu, Hargeisa, Kismayo, Baidoa, and field locations.",
    canonicalUrl: `https://somkenjobs.com/un-jobs/${countryKey}`,
    query: { country, search: "UN" },
    contentTitle: `United Nations vacancies in ${country}`,
    contentBody: `This page focuses on UN jobs in ${country}, including roles with United Nations agencies, humanitarian partners, and development programs. Use it to compare current vacancies, employers, locations, and deadlines before opening the full job details.`,
    relatedLinks: [
      { label: "All UN Jobs", href: "/un-jobs" },
      { label: `Jobs in ${country}`, href: `/jobs/country/${countryKey}` },
      localCityLink,
      { label: `NGO Jobs in ${country}`, href: `/ngo-jobs/${countryKey}` },
      { label: "NGO Jobs", href: "/ngo-jobs" },
      { label: "All Jobs", href: "/jobs" },
    ],
    ...buildGuideContent(`UN Jobs in ${country}`, country),
  };
}

function buildGuideContent(topic: string, _place: string) {
  return {
    faqs: [
      {
        question: `Are the ${topic.toLowerCase()} listings current?`,
        answer: "Somken Jobs refreshes listings regularly and filters public job pages to focus on active opportunities. Always confirm the deadline and application instructions on the full job detail page before applying.",
      },
      {
        question: "Can I apply directly from Somken Jobs?",
        answer: "Most listings provide application instructions, an employer link, an email address, or details about where to submit your documents. Follow the official instructions shown on the job detail page.",
      },
      {
        question: "What types of employers are included?",
        answer: "Listings can include NGOs, UN agencies, development organizations, public-service employers, private companies, and professional organizations depending on the page topic and available vacancies.",
      },
    ],
  };
}

type LandingSnapshot = LandingJobsData & { generatedAt: number };

function readLandingSnapshot(path: string): LandingSnapshot | undefined {
  try {
    const text = document.getElementById("landing-jobs-data")?.textContent;
    if (!text) return;
    const snapshot = JSON.parse(text) as LandingSnapshot;
    if (snapshot.path === path && Array.isArray(snapshot.jobs) && Number.isFinite(snapshot.generatedAt)) {
      return snapshot;
    }
  } catch {
    // A missing or stale server snapshot never prevents a fresh API request.
  }
}

export default function JobLanding() {
  const config = useLandingConfig();
  if (!config) {
    return <main className="max-w-lg mx-auto p-8">
      <SEOHead title="Job search not found | Somken Jobs" noindex />
      <h1 className="text-2xl font-bold">Job search not found</h1>
      <Link href="/jobs" className="text-primary underline">Browse all jobs</Link>
    </main>;
  }
  return <ConfiguredLanding key={config.canonicalUrl} config={config} />;
}

function ConfiguredLanding({ config }: { config: LandingConfig }) {
  const path = new URL(config.canonicalUrl).pathname;
  const snapshot = readLandingSnapshot(path);
  const { data, isPending, isError, isFetching, refetch } = useQuery<LandingJobsData>({
    queryKey: ["/api/jobs/landing", { path }],
    queryFn: async ({ signal }) => {
      const controller = new AbortController();
      const cancel = () => controller.abort();
      signal.addEventListener("abort", cancel, { once: true });
      const timeout = window.setTimeout(cancel, 12_000);
      try {
        const response = await fetch(`/api/jobs/landing?path=${encodeURIComponent(path)}`, {
          signal: controller.signal,
          credentials: "omit",
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Could not load current opportunities");
        return await response.json();
      } finally {
        window.clearTimeout(timeout);
        signal.removeEventListener("abort", cancel);
      }
    },
    initialData: snapshot,
    initialDataUpdatedAt: snapshot?.generatedAt,
    staleTime: 60_000,
    retry: false,
  });

  const visibleJobs = data?.jobs || [];
  const relatedLinks = Array.from(new Map(config.relatedLinks
    .filter(link => link.href !== path).map(link => [link.href, link])).values());

  // SSR supplies these tags on direct loads. Update them on SPA navigation, and
  // do not leave an old page's CollectionPage / BreadcrumbList on job details.
  useEffect(() => {
    document.querySelectorAll("script[data-landing-seo]").forEach(tag => tag.remove());
    if (!data) return;
    const schema = [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: config.h1,
        description: config.description,
        url: config.canonicalUrl,
        isPartOf: { "@type": "WebSite", name: "Somken Jobs", url: "https://somkenjobs.com/" },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: data.totalJobs,
          itemListElement: data.jobs.slice(0, 10).map((job, index) => ({
            "@type": "ListItem", position: index + 1,
            url: `https://somkenjobs.com/jobs/${generateJobSlug(job.title, job.id)}`,
            name: job.title,
          })),
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://somkenjobs.com/" },
          { "@type": "ListItem", position: 2, name: "Jobs", item: "https://somkenjobs.com/jobs" },
          { "@type": "ListItem", position: 3, name: config.h1, item: config.canonicalUrl },
        ],
      },
    ];
    const tags = schema.map(value => {
      const tag = document.createElement("script");
      tag.type = "application/ld+json";
      tag.setAttribute("data-landing-seo", "");
      tag.textContent = JSON.stringify(value);
      document.head.appendChild(tag);
      return tag;
    });
    return () => tags.forEach(tag => tag.remove());
  }, [config.canonicalUrl, config.description, config.h1, data]);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={config.title}
        description={config.description}
        canonicalUrl={config.canonicalUrl}
        pageType="search"
        optimizeTitleAndDescription={false}
      />
      <Header />

      <section className="bg-[#0077B5] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl">
            <Badge className="bg-white/15 text-white border-white/30 mb-4">Somken Jobs</Badge>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">{config.h1}</h1>
            <p className="text-white/90 text-lg leading-relaxed">{config.description}</p>
            <div className="flex flex-wrap gap-4 mt-6 text-sm">
              {data ? <>
                <span className="inline-flex items-center gap-2"><Briefcase className="h-4 w-4" /> {data.totalJobs} current listings</span>
                <span className="inline-flex items-center gap-2"><Building2 className="h-4 w-4" /> {data.organizations} employers</span>
                {data.countries.length > 0 && <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4" /> {data.countries.join(", ")}</span>}
              </> : <span role="status">{isError ? "Current listing counts unavailable" : "Checking current listings…"}</span>}
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm mb-6" aria-label="Related job searches">
          {relatedLinks.slice(0, 4).map(link =>
            <Link href={link.href} key={link.href} className="text-primary underline underline-offset-4">{link.label}</Link>
          )}
        </nav>
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8">
          <section className="min-w-0">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-foreground mb-2">Latest Openings</h2>
              <p className="text-muted-foreground">
                {data ? `Showing ${visibleJobs.length} of ${data.totalJobs} matching jobs.` : isError ? "We could not load the latest listings." : "Loading current opportunities…"}
              </p>
            </div>

            {isPending ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, index) => (
                  <div key={index} className="job-card animate-pulse">
                    <div className="h-6 bg-muted rounded mb-3" />
                    <div className="h-4 bg-muted rounded w-2/3 mb-4" />
                    <div className="h-16 bg-muted rounded" />
                  </div>
                ))}
              </div>
            ) : isError && !data ? (
              <Card>
                <CardContent className="py-8 text-center" role="alert">
                  <p className="font-medium">Current opportunities are temporarily unavailable.</p>
                  <Button className="mt-4" onClick={() => refetch()} disabled={isFetching}>Try again</Button>
                </CardContent>
              </Card>
            ) : visibleJobs.length > 0 ? (
              <div className="space-y-4">
                {visibleJobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
                <Button asChild variant="outline"><Link href="/jobs">Browse all jobs</Link></Button>
              </div>
            ) : (
              <Card>
                <CardContent className="py-10 text-center">
                  <Search className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="font-medium">No matching jobs found right now.</p>
                  <p className="text-muted-foreground text-sm mt-2">Browse all jobs or check back after the next update.</p>
                  <Button asChild className="mt-4">
                    <Link href="/jobs">Browse All Jobs</Link>
                  </Button>
                </CardContent>
              </Card>
            )}
            {isError && data && <p role="status" className="text-sm text-muted-foreground mt-4">Could not refresh listings. <button className="underline" onClick={() => refetch()}>Try again</button></p>}
            <div className="mt-8 border-t pt-5 text-sm text-muted-foreground leading-relaxed">
              <h2 className="font-semibold text-base text-foreground mb-2">How to apply</h2>
              Open a vacancy, check its location, requirements and closing date, then follow the employer's application instructions. <Link href="/career-resources" className="text-primary underline">Career resources</Link> can help with your CV and application.
            </div>
          </section>

          <aside className="space-y-6">
            {/* House advert. The tall creative was drawn for a 320px rail,
                which is exactly this column. On mobile the rail stacks to
                full width, where a 2:3 tower would swallow the screen, so
                the square unit takes over. */}
            <SahanAd slot="skyscraper" className="hidden lg:block" />
            <SahanAd slot="mpu" className="lg:hidden" />

            <Card>
              <CardHeader>
                <CardTitle>{config.contentTitle}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">{config.contentBody}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Related Searches</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {relatedLinks.map((link) => (
                  <Link key={link.href} href={link.href} className="block text-sm text-primary hover:underline">
                    {link.label}
                  </Link>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Job Search Questions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {config.faqs.map((faq) => (
                  <div key={faq.question}>
                    <h3 className="font-semibold text-foreground">{faq.question}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mt-1">{faq.answer}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
