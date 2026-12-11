// Usage: node scripts/curate.ts atlas|roadmap [--only <id-prefix>] [--write]
// Reads curation/*.json, fetches every binding, prints a report, and with --write saves src/curated/<tree>/<id>.json.
// Set CURATE_CONTACT to an email or URL so the sources can reach you (Wikimedia asks for it).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { curateAtlas, curateRoadmap, validateRoadmap, validateTree } from "../src/curate/pipeline.ts";
import type { AtlasTree, Fetch, Roadmap } from "../src/curate/types.ts";

const [, , which, ...rest] = process.argv;
const only = rest.includes("--only") ? rest[rest.indexOf("--only") + 1] : undefined;
const write = rest.includes("--write");
const contact = process.env.CURATE_CONTACT;
const userAgent = `rf-academy-notebook/1.0${contact ? ` (${contact})` : ""}`;
const root = join(dirname(new URL(import.meta.url).pathname), "..");
const load = <T>(f: string) => JSON.parse(readFileSync(join(root, "curation", f), "utf8")) as T;

const tree = load<AtlasTree>("atlas.tree.json");
const roadmap = load<Roadmap>("roadmap.syllabus.json");
const errs = [...validateTree(tree), ...validateRoadmap(roadmap, new Set(tree.nodes.map((n) => n.id)))];
if (errs.length) { console.error("Structure errors:\n" + errs.join("\n")); process.exit(1); }

const opts = { fetch: fetch as unknown as Fetch, userAgent, now: new Date().toISOString(), only, delayMs: 600 };
const res = which === "roadmap" ? await curateRoadmap(roadmap, opts) : await curateAtlas(tree, opts);
for (const r of res.records) console.log(`ok  ${r.id}: ${r.parts.map((p) => p.adapter).join(", ")}`);
for (const p of res.problems) console.log(`BAD ${p.id} [${p.binding.adapter}:${p.binding.ref}] ${p.message}`);
if (write) {
  for (const r of res.records) {
    if (!r.parts.length) continue;
    const file = join(root, "src", "curated", which === "roadmap" ? "roadmap" : "atlas", r.id + ".json");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(r, null, 1) + "\n");
  }
  console.log(`wrote ${res.records.filter((r) => r.parts.length).length} records`);
}
process.exit(res.problems.length ? 2 : 0);
