/**
 * Corrects the country stored on existing jobs (e.g. Gode saved as Somalia).
 * New jobs are corrected on import; this is a one-off for older rows.
 *
 *   npx tsx scripts/fix-job-countries.ts            # list changes only
 *   npx tsx scripts/fix-job-countries.ts --apply    # save them
 */
import { and, eq } from "drizzle-orm";
import { jobs } from "../shared/schema";
import { db, pool } from "../server/db";
import { resolveJobCountry } from "../server/utils/jobCountry";

const apply = process.argv.includes("--apply");
const rows: Array<{ id: number; location: string; country: string; source: string }> = await db
  .select({ id: jobs.id, location: jobs.location, country: jobs.country, source: jobs.source })
  .from(jobs);

const summary = new Map<string, number>();
let changed = 0;
for (const row of rows) {
  const country = resolveJobCountry(row);
  if (country === row.country) continue;
  changed++;
  const key = `${row.location}: ${row.country} -> ${country}`;
  summary.set(key, (summary.get(key) ?? 0) + 1);
  // The second condition leaves a row alone if someone edited it meanwhile.
  if (apply) await db.update(jobs).set({ country }).where(and(eq(jobs.id, row.id), eq(jobs.country, row.country)));
}
for (const [key, count] of Array.from(summary).sort((a, b) => b[1] - a[1])) console.log(`${count} × ${key}`);
console.log(`${changed} of ${rows.length} jobs ${apply ? "corrected" : "would change (run with --apply to save)"}`);
await pool.end();
