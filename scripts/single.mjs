// Inline the built script and styles into one HTML file (opens offline, no server needed).
import { readFileSync, writeFileSync } from "node:fs";
let html = readFileSync("dist/index.html", "utf8");
const read = (p) => readFileSync("dist/" + p.replace(/^\.\//, ""), "utf8");
let js = "";
html = html.replace(/<script[^>]*src="([^"]+)"[^>]*><\/script>/, (_, p) => { js = read(p).replaceAll("</script", "<\\/script").replaceAll("<!--", "<\\!--"); return ""; });
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/, (_, p) => `<style>${read(p)}</style>`);
html = html.replace("</body>", () => `<script type="module">${js}</script>\n</body>`);
writeFileSync("dist/rf-academy.html", html);
