import { getJson } from "./http.ts";
import { licence } from "./licence.ts";
import type { Fetch, Part } from "./types.ts";

interface Entity {
  labels?: Record<string, { value: string }>;
  descriptions?: Record<string, { value: string }>;
  claims?: Record<string, { mainsnak?: { datavalue?: { value?: { amount?: string; unit?: string } } } }[]>;
  lastrevid?: number;
}

/** Wikidata statements (CC0). Quantities only: value plus the unit's QID (resolved to a label by the caller if wanted). */
export async function wikidataFacts(qid: string, props: string[], fetchFn: Fetch, ua: string, now: string): Promise<Part> {
  const url = `https://www.wikidata.org/wiki/Special:EntityData/${qid}.json`;
  const json = (await getJson(fetchFn, url, ua)) as { entities?: Record<string, Entity> };
  const e = json.entities?.[qid];
  if (!e) throw new Error(`Wikidata ${qid}: no entity`);
  const facts: NonNullable<Part["facts"]> = {};
  for (const p of props) {
    const vals = (e.claims?.[p] ?? [])
      .map((c) => c.mainsnak?.datavalue?.value)
      .filter((v): v is { amount: string; unit?: string } => !!v && typeof v.amount === "string")
      .map((v) => ({ value: Number(v.amount), unit: v.unit?.split("/").pop() }));
    if (vals.length) facts[p] = vals;
  }
  return {
    role: "facts",
    adapter: "wikidata",
    title: e.labels?.en?.value ?? qid,
    tagline: e.descriptions?.en?.value,
    facts,
    attribution: {
      author: "Wikidata contributors",
      title: e.labels?.en?.value ?? qid,
      sourceUrl: `https://www.wikidata.org/wiki/${qid}`,
      revision: e.lastrevid ? String(e.lastrevid) : undefined,
      retrieved: now,
      licence: licence("CC0-1.0"),
      verbatim: true,
    },
  };
}
