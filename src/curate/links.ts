// Link-only sources for the Reference sub-tab: we store a pointer (URL, title, publisher, section) and a machine
// check of the pointer. We never copy the page's text. See docs/CURATION.md ("Reference links").

export type RefSection = "textbook" | "course" | "video" | "standard" | "regulation" | "glossary" | "vendor" | "site";

/** How the candidate was found. "search" = came from a web search result; "known" = a well-known official page the
 *  curator listed from memory. Neither means it is correct: only a passing check does. */
export type Found = "search" | "known";

export interface RefLink {
  id: string;
  section: RefSection;
  url: string;
  /** Our label, used only if the page has no <title>. The page's own title is stored after the check. */
  title: string;
  publisher: string;
  found: Found;
  /** Atlas node ids this link helps explain. */
  atlas?: string[];
  /** Free to read? Curator's judgement; the page is the authority. */
  access?: "free" | "free-account" | "paid";
}

export interface ReferenceFile {
  version: 1;
  links: RefLink[];
}

export type CheckStatus = "ok" | "redirected" | "blocked" | "dead" | "error";

export interface LinkCheck {
  id: string;
  status: CheckStatus;
  httpStatus?: number;
  /** Where the request ended up after redirects. */
  finalUrl?: string;
  /** The page's own <title>, verbatim. */
  pageTitle?: string;
  checked: string;
  message?: string;
}

export type LinkFetch = (url: string, init?: { headers?: Record<string, string>; redirect?: "follow"; signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  url: string;
  text(): Promise<string>;
}>;

export function validateReference(f: ReferenceFile): string[] {
  const errs: string[] = [];
  const ids = new Set<string>();
  const urls = new Set<string>();
  for (const l of f.links) {
    if (ids.has(l.id)) errs.push(`duplicate id ${l.id}`);
    ids.add(l.id);
    if (urls.has(l.url)) errs.push(`duplicate url ${l.url}`);
    urls.add(l.url);
    try {
      if (new URL(l.url).protocol !== "https:") errs.push(`${l.id}: not https`);
    } catch {
      errs.push(`${l.id}: bad url ${l.url}`);
    }
  }
  return errs;
}

export function extractTitle(html: string): string | undefined {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html.slice(0, 200_000));
  if (!m) return undefined;
  const t = m[1]
    .replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\s+/g, " ").trim();
  return t || undefined;
}

/** Fetch one URL and classify it. 401/403/429 are "blocked" (the site refuses bots, the page may be fine): they are
 *  reported, never counted as verified. 404/410 are "dead". */
const CHALLENGE = /bot detection|request access|just a moment|attention required|access denied|captcha|are you a robot/i;
/** Last two host labels (good enough here; no ccTLD list): www.ofcom.org.uk -> org.uk is wrong but only compared with itself. */
const registrable = (u: string): string => new URL(u).hostname.split(".").slice(-2).join(".");

export async function checkLink(l: RefLink, fetchFn: LinkFetch, userAgent: string, now: string, timeoutMs = 30_000): Promise<LinkCheck> {
  const first = await checkOnce(l, fetchFn, userAgent, now, timeoutMs);
  if (first.status !== "error" && first.httpStatus !== 429) return first;
  await new Promise((r) => setTimeout(r, first.httpStatus === 429 ? 10_000 : 2000));
  return checkOnce(l, fetchFn, userAgent, now, timeoutMs);
}

async function checkOnce(l: RefLink, fetchFn: LinkFetch, userAgent: string, now: string, timeoutMs: number): Promise<LinkCheck> {
  const base = { id: l.id, checked: now };
  try {
    const res = await fetchFn(l.url, {
      headers: { "User-Agent": userAgent, Accept: "text/html,application/pdf;q=0.9,*/*;q=0.5" },
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status === 404 || res.status === 410) return { ...base, status: "dead", httpStatus: res.status, message: `HTTP ${res.status}` };
    if (res.status === 401 || res.status === 403 || res.status === 429) return { ...base, status: "blocked", httpStatus: res.status, message: `HTTP ${res.status}` };
    if (!res.ok) return { ...base, status: "error", httpStatus: res.status, message: `HTTP ${res.status}` };
    const body = await res.text().catch(() => "");
    const pageTitle = extractTitle(body);
    // A bot-challenge page answers 200 but is not the page we want.
    if (pageTitle && CHALLENGE.test(pageTitle)) return { ...base, status: "blocked", httpStatus: res.status, finalUrl: res.url, pageTitle, message: "bot challenge page" };
    // Redirected to another site (not just www or a path change): not the page we pointed at.
    if (res.url && registrable(res.url) !== registrable(l.url)) return { ...base, status: "blocked", httpStatus: res.status, finalUrl: res.url, pageTitle, message: "redirected to a different site" };
    const moved = res.url && new URL(res.url).href.replace(/\/$/, "") !== new URL(l.url).href.replace(/\/$/, "");
    return { ...base, status: moved ? "redirected" : "ok", httpStatus: res.status, finalUrl: res.url || l.url, pageTitle };
  } catch (e) {
    return { ...base, status: "error", message: (e as Error).message };
  }
}

export async function checkAll(f: ReferenceFile, fetchFn: LinkFetch, userAgent: string, now: string, delayMs = 500): Promise<LinkCheck[]> {
  const out: LinkCheck[] = [];
  for (const l of f.links) {
    out.push(await checkLink(l, fetchFn, userAgent, now));
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
  }
  return out;
}

/** Only links whose check passed (ok, or redirected to a page that answered) are meant for the UI. */
export const isVerified = (c: LinkCheck | undefined): boolean => c?.status === "ok" || c?.status === "redirected";
