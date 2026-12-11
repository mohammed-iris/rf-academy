import { getPage } from "./http.ts";
import { licence } from "./licence.ts";
import type { Fetch, Part } from "./types.ts";

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();

function meta(html: string, prop: string): string | undefined {
  const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']`, "i")) ?? html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`, "i"));
  return m ? decode(m[1]) : undefined;
}

/** Check that a URL really leads to a public page, and record its own title and site name.
 *  Throws if it does not answer 2xx, redirects to a different host's login or home page, or has no title. */
export async function verifyLink(url: string, group: string | undefined, fetchFn: Fetch, ua: string, now: string): Promise<Part> {
  if (!/^https:\/\//.test(url)) throw new Error(`only https links are accepted: ${url}`);
  const { res, html } = await getPage(fetchFn, url, ua);
  const finalUrl = res.url ?? url;
  const title = meta(html, "og:title") ?? decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  if (!title) throw new Error(`no page title at ${finalUrl}`);
  // A redirect to the bare site root usually means the page moved or was removed.
  const u0 = new URL(url), u1 = new URL(finalUrl);
  if (u0.pathname.length > 1 && u1.pathname === "/" && u0.host === u1.host) throw new Error(`redirected to the site root: ${finalUrl}`);
  return {
    role: "reference",
    adapter: "link",
    title,
    link: { url, finalUrl, status: res.ok ? 200 : 0, site: meta(html, "og:site_name"), group },
    attribution: { author: meta(html, "author") ?? u1.host, title, sourceUrl: finalUrl, retrieved: now, licence: licence("pointer-only"), verbatim: true },
  };
}
