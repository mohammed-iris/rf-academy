// Old mock-up addresses (/mockups/<page>.html) forward to the page that replaced them.
// Usage: node scripts/redirects.mjs <folder>
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { hrefOfFile } from "../src/experiments.ts";
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const page = (to) => `<!doctype html><meta charset="utf-8"><title>Moved</title><link rel="canonical" href="../${to}"><meta http-equiv="refresh" content="0;url=../${to}"><a href="../${to}">This page has moved</a>\n`;
for (const f of readdirSync("docs/mockups").filter((f) => f.endsWith(".html"))) {
  const to = hrefOfFile(f);
  if (!to) throw new Error(`docs/mockups/${f} is not in src/experiments.ts`);
  writeFileSync(`${out}/${f}`, page(to));
}
writeFileSync(`${out}/index.html`, page("#atlas"));
