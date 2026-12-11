import { getJson } from "./http.ts";
import { licence } from "./licence.ts";
import type { Fetch, Part } from "./types.ts";

interface Summary {
  type?: string;
  title?: string;
  displaytitle?: string;
  description?: string;
  extract?: string;
  revision?: string;
  timestamp?: string;
  wikibase_item?: string;
  content_urls?: { desktop?: { page?: string } };
}

/** Wikipedia page summary: plain-text lead paragraph, short description, revision. Text is CC BY-SA 4.0. */
export async function wikipediaSummary(title: string, fetchFn: Fetch, ua: string, now: string): Promise<{ part: Part; qid?: string }> {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}?redirect=true`;
  const s = (await getJson(fetchFn, url, ua)) as Summary;
  if (s.type === "disambiguation") throw new Error(`"${title}" is a disambiguation page; pick a specific article`);
  if (!s.extract || !s.title) throw new Error(`"${title}" returned no extract`);
  const page = s.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;
  const part: Part = {
    role: "summary",
    adapter: "wikipedia",
    title: s.title,
    text: s.extract,
    tagline: s.description,
    attribution: {
      author: "Wikipedia contributors",
      title: s.title,
      sourceUrl: page,
      revision: s.revision,
      retrieved: now,
      licence: licence("CC-BY-SA-4.0"),
      verbatim: true,
    },
  };
  return { part, qid: s.wikibase_item };
}
