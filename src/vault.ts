// Notebook vault: parse Obsidian-style Markdown entries, resolve [[wikilinks]] and build backlinks. Pure, no DOM.

export type Value = string | number | (string | number)[];
export interface Entry {
  id: string;
  title: string;
  file: string;
  meta: Record<string, Value>;
  /** Markdown body split at "## " headings; text before the first heading is under "". */
  sections: Record<string, string>;
  /** Wikilink targets as written, from front matter `links` and the body, in order, without duplicates. */
  links: string[];
}
export interface Vault {
  entries: Entry[];
  byId: Map<string, Entry>;
  resolve(target: string): Entry | undefined;
  backlinks(id: string): Entry[];
}

export const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-");

function scalar(raw: string): string | number {
  const s = raw.trim().replace(/^(["'])(.*)\1$/, "$2");
  return s !== "" && /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? Number(s) : s;
}

/** Split a front matter list body on commas that are outside quotes and outside [[ ]]. */
function splitList(body: string): string[] {
  const out: string[] = [];
  let cur = "", quote = "", depth = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quote) { if (ch === quote) quote = ""; cur += ch; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === "[") depth++;
    if (ch === "]") depth--;
    if (ch === "," && depth === 0) { out.push(cur); cur = ""; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

/** Front matter: `key: value` lines, inline lists `[a, b]`, block lists (`- a`), `#` comments. Enough for entries. */
export function parseFrontMatter(text: string): { meta: Record<string, Value>; body: string } {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: text };
  const meta: Record<string, Value> = {};
  let listKey = "";
  for (const line of m[1].split(/\r?\n/)) {
    const clean = line.replace(/\s+#.*$/, "");
    const item = clean.match(/^\s*-\s+(.*)$/);
    if (item && listKey) { (meta[listKey] as (string | number)[]).push(scalar(item[1])); continue; }
    const kv = clean.match(/^([\w-]+):\s*(.*)$/);
    if (!kv) continue;
    const [, key, raw] = kv;
    listKey = "";
    if (raw === "") { meta[key] = []; listKey = key; }
    else if (raw.startsWith("[") && raw.endsWith("]") && !raw.startsWith("[[")) meta[key] = splitList(raw.slice(1, -1)).map(scalar);
    else meta[key] = scalar(raw);
  }
  return { meta, body: text.slice(m[0].length) };
}

export function splitSections(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  let head = "", buf: string[] = [];
  const flush = () => { const t = buf.join("\n").trim(); if (t || head) out[head] = t; };
  for (const line of body.split(/\r?\n/)) {
    const h = line.match(/^##\s+(.+?)\s*#*$/);
    if (h) { flush(); head = h[1]; buf = []; } else buf.push(line);
  }
  flush();
  return out;
}

const WIKI = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g;
export function wikilinks(text: string): string[] {
  return [...text.matchAll(WIKI)].map((m) => m[1].trim());
}

export function parseEntry(file: string, text: string): Entry {
  const { meta, body } = parseFrontMatter(text);
  const base = file.split("/").pop()!.replace(/\.md$/i, "");
  const title = String(meta.title ?? base);
  const id = String(meta.id ?? slug(base));
  const fm = ([] as (string | number)[]).concat((meta.links as never) ?? []).flatMap((l) => wikilinks(String(l)).concat(/\[\[/.test(String(l)) ? [] : [String(l)]));
  const links = [...new Set([...fm, ...wikilinks(body)])];
  return { id, title, file, meta, sections: splitSections(body), links };
}

export function buildVault(files: Record<string, string>): Vault {
  const entries = Object.entries(files).map(([f, t]) => parseEntry(f, t)).sort((a, b) => a.title.localeCompare(b.title));
  const byId = new Map(entries.map((e) => [e.id, e]));
  const names = new Map<string, Entry>();
  for (const e of entries) for (const n of [e.title, e.id, e.file.split("/").pop()!.replace(/\.md$/i, "")]) names.set(n.toLowerCase(), e);
  const resolve = (t: string) => names.get(t.trim().toLowerCase()) ?? byId.get(slug(t));
  const back = new Map<string, Entry[]>();
  for (const e of entries) for (const l of e.links) { const to = resolve(l); if (to && to !== e) back.set(to.id, [...(back.get(to.id) ?? []).filter((x) => x !== e), e]); }
  return { entries, byId, resolve, backlinks: (id) => back.get(id) ?? [] };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Replace [[wikilinks]] with HTML links (or a "not written yet" marker) before Markdown rendering. */
export function linkify(md: string, vault: Vault): string {
  return md.replace(WIKI, (_, target: string, alias?: string) => {
    const e = vault.resolve(target), label = esc((alias ?? target).trim());
    return e ? `<a class="wl" href="#${esc(e.id)}">${label}</a>` : `<span class="wl missing" title="Not written yet">${label}</span>`;
  });
}
