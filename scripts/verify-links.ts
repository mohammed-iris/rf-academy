// Usage: node scripts/verify-links.ts [--write]
// Reads curation/reference.json, checks every URL one at a time, prints a report and with --write saves
// src/curated/reference.json ({links, checks}). Exit code 2 if any link failed.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { checkAll, isVerified, validateReference } from "../src/curate/links.ts";
import type { LinkFetch, ReferenceFile } from "../src/curate/links.ts";

const root = join(dirname(new URL(import.meta.url).pathname), "..");
const ref = JSON.parse(readFileSync(join(root, "curation", "reference.json"), "utf8")) as ReferenceFile;
const errs = validateReference(ref);
if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
const contact = process.env.CURATE_CONTACT;
const ua = `rf-academy-notebook/1.0${contact ? ` (${contact})` : ""}`;
const checks = await checkAll(ref, fetch as unknown as LinkFetch, ua, new Date().toISOString());
for (const c of checks) console.log(`${c.status.padEnd(10)} ${c.id}${c.finalUrl && c.status === "redirected" ? " -> " + c.finalUrl : ""}${c.message ? "  " + c.message : ""}`);
const bad = checks.filter((c) => !isVerified(c));
console.log(`${checks.length - bad.length}/${checks.length} verified`);
if (process.argv.includes("--write")) writeFileSync(join(root, "src", "curated", "reference.json"), JSON.stringify({ version: 1, links: ref.links, checks }, null, 1) + "\n");
process.exit(bad.length ? 2 : 0);
