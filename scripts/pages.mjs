// Builds the published folder: one HTML file per page, all using the same script and styles, plus the sitemap.
// Usage: npm run build && node scripts/pages.mjs _site
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";
const out = process.argv[2];
if (!out) throw new Error("Usage: node scripts/pages.mjs <folder>");
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
try {
  const p = await server.ssrLoadModule("/src/published.ts");
  const shell = readFileSync("dist/index.html", "utf8").replaceAll('"./assets/', `"${p.BASE}assets/`);
  if (!shell.includes(`${p.BASE}assets/`)) throw new Error("dist/index.html has no script to load");
  const page = (head, body) => shell.replace(/<title>[\s\S]*?<\/title>/, () => head).replace('<div id="app"></div>', () => `<div id="app">${body}</div>`);
  mkdirSync(out, { recursive: true });
  cpSync("dist/assets", `${out}/assets`, { recursive: true });
  for (const a of p.ADDRESSES) {
    mkdirSync(`${out}/${a.path}`, { recursive: true });
    writeFileSync(`${out}/${a.path}/index.html`, page(p.headOf(a), p.bodyOf(a)));
  }
  // The bare address opens the main site's Radio section, and old "#" addresses start here.
  writeFileSync(`${out}/index.html`, page(`<title>RF Academy · Mohammed Iris</title>\n<link rel="canonical" href="${p.SITE}/radio/">`, p.indexBody()));
  writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${p.ADDRESSES.map((a) => `<url><loc>${p.SITE}${p.urlOf(a)}</loc></url>`).join("\n")}\n</urlset>\n`);
  console.log(`${p.ADDRESSES.length} pages`);
} finally { await server.close(); }
