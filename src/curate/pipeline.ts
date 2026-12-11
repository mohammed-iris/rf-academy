import { verifyLink } from "./link.ts";
import { openLibraryBook } from "./openlibrary.ts";
import { wikidataFacts } from "./wikidata.ts";
import { wikipediaSummary } from "./wikipedia.ts";
import type { AtlasTree, Binding, CuratedRecord, Fetch, Part, Problem, Roadmap } from "./types.ts";

export interface RunOptions {
  fetch: Fetch;
  userAgent: string;
  now: string;
  /** Only nodes whose id equals or starts with this prefix, plus their ancestors are not needed (records are per node). */
  only?: string;
  /** Pause between requests, ms. */
  delayMs?: number;
}

export interface RunResult {
  records: CuratedRecord[];
  problems: Problem[];
}

/** Fetch every binding for one id. A failed binding becomes a Problem; the rest still run. */
export async function curateBindings(id: string, bindings: Binding[], o: RunOptions): Promise<{ record: CuratedRecord; problems: Problem[] }> {
  const parts: Part[] = [];
  const problems: Problem[] = [];
  let qid: string | undefined;
  for (const b of bindings) {
    try {
      let part: Part;
      if (b.adapter === "wikipedia") {
        const r = await wikipediaSummary(b.ref, o.fetch, o.userAgent, o.now);
        part = r.part;
        qid = r.qid ?? qid;
      } else if (b.adapter === "wikidata") {
        const target = b.ref === "via:wikipedia" ? qid : b.ref;
        if (!target) throw new Error("no QID: bind a wikipedia article first, or give a QID");
        part = await wikidataFacts(target, b.props ?? [], o.fetch, o.userAgent, o.now);
      } else if (b.adapter === "link") {
        part = await verifyLink(b.ref, b.group, o.fetch, o.userAgent, o.now);
      } else {
        part = await openLibraryBook(b.ref, o.fetch, o.userAgent, o.now);
      }
      if (b.expectTitle && !part.title.toLowerCase().includes(b.expectTitle.toLowerCase())) {
        throw new Error(`expected title containing "${b.expectTitle}", got "${part.title}"`);
      }
      parts.push(part);
    } catch (e) {
      problems.push({ id, binding: b, message: (e as Error).message });
    }
    if (o.delayMs) await new Promise((r) => setTimeout(r, o.delayMs));
  }
  return { record: { id, parts }, problems };
}

export async function curateAtlas(tree: AtlasTree, o: RunOptions): Promise<RunResult> {
  const out: RunResult = { records: [], problems: [] };
  for (const n of tree.nodes) {
    if (o.only && !(n.id === o.only || n.id.startsWith(o.only + "/"))) continue;
    if (!n.bindings.length) continue;
    const r = await curateBindings(n.id, n.bindings, o);
    out.records.push(r.record);
    out.problems.push(...r.problems);
  }
  return out;
}

export async function curateRoadmap(rm: Roadmap, o: RunOptions): Promise<RunResult> {
  const out: RunResult = { records: [], problems: [] };
  for (const it of rm.items) {
    if (o.only && !(it.id === o.only || it.id.startsWith(o.only + "/"))) continue;
    if (!it.bindings.length) continue;
    const r = await curateBindings(it.id, it.bindings, o);
    out.records.push(r.record);
    out.problems.push(...r.problems);
  }
  return out;
}

/** Structural checks on a tree, no network: unique ids, parents exist, edges resolve, ranges ordered. */
export function validateTree(tree: AtlasTree): string[] {
  const errs: string[] = [];
  const ids = new Set<string>();
  for (const n of tree.nodes) {
    if (ids.has(n.id)) errs.push(`duplicate id ${n.id}`);
    ids.add(n.id);
  }
  for (const n of tree.nodes) {
    if (n.parent !== null && !ids.has(n.parent)) errs.push(`${n.id}: unknown parent ${n.parent}`);
    for (const e of n.edges ?? []) if (!ids.has(e.to)) errs.push(`${n.id}: edge to unknown ${e.to}`);
    if (n.range && !(n.range[0] > 0 && n.range[0] < n.range[1])) errs.push(`${n.id}: bad range`);
  }
  for (const c of tree.chains) for (const b of c.blocks) if (!ids.has(b)) errs.push(`chain ${c.id}: unknown block ${b}`);
  return errs;
}

export function validateRoadmap(rm: Roadmap, atlasIds: Set<string>): string[] {
  const errs: string[] = [];
  const items = new Set(rm.items.map((i) => i.id));
  for (const s of rm.stages) for (const t of s.topics) {
    for (const i of t.items) if (!items.has(i)) errs.push(`${t.id}: unknown item ${i}`);
    for (const a of t.atlas ?? []) if (!atlasIds.has(a)) errs.push(`${t.id}: unknown atlas node ${a}`);
  }
  return errs;
}
