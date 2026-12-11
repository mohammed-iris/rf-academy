// Types for the curation framework. See docs/CURATION.md.
// Rule: prose in a Record always comes from a source, never from us. We write only structure (the tree).

export type Fetch = (url: string, init?: { headers?: Record<string, string> }) => Promise<{
  ok: boolean;
  status: number;
  headers: { get(name: string): string | null };
  json(): Promise<unknown>;
  text(): Promise<string>;
  url?: string;
}>;

export type AdapterName = "wikipedia" | "wikidata" | "openlibrary" | "link";

/** One binding: "this tree node takes this part from that source". Written by hand in the tree. */
export interface Binding {
  adapter: AdapterName;
  /** What the part is for on the page. */
  role: "summary" | "facts" | "book" | "reference";
  /** wikipedia: article title. wikidata: "via:wikipedia" (QID taken from the article) or a QID. openlibrary: ISBN. */
  ref: string;
  /** Sanity check: the fetched title must contain this (case-insensitive). Catches wrong pages and renamed pages. */
  expectTitle?: string;
  /** wikidata: property ids to read as quantities, e.g. ["P2144"]. */
  props?: string[];
  /** link: which Reference section it belongs to (standard, regulation, video, textbook, glossary, article, tool). */
  group?: string;
}

export type AtlasKind = "root" | "band" | "use" | "system" | "block" | "component" | "concept" | "hardware" | "group";
export type UseFamily = "broadcast" | "data" | "nav" | "sat" | "link" | "hobby";
export type BlockType = "source" | "modulator" | "mixer" | "amplifier" | "filter" | "antenna" | "converter";

export interface AtlasNode {
  id: string;
  kind: AtlasKind;
  /** Display name. Only a fallback: the sourced label wins when present. */
  name: string;
  parent: string | null;
  /** Position on the spectrum axis, Hz. Structure, not content (ITU band limits are definitions). */
  range?: [number, number];
  /** use: service family, colours the ruler. block: kind of circuit block, colours the diagram. */
  family?: UseFamily;
  type?: BlockType;
  bindings: Binding[];
  /** Typed edges that are not parent/child: "needs" (use -> block), "variant-of", "see-also". */
  edges?: { type: "needs" | "variant-of" | "see-also"; to: string }[];
}

export interface AtlasTree {
  version: 1;
  nodes: AtlasNode[];
  /** Signal-path orderings for the radio view. Block ids in order from antenna side to baseband side. */
  chains: { id: string; name: string; blocks: string[] }[];
}

export type Access = "open-licensed" | "free" | "free-account" | "paid";

export interface RoadmapItem {
  id: string;
  kind: "textbook" | "course" | "certification" | "video" | "tool";
  /** Curator's access judgement. Overridden by the source's licence when the source states one. */
  access: Access;
  bindings: Binding[];
  /** Official page for things with no API (certifications). Stored as a pointer only. */
  officialUrl?: string;
}

export interface RoadmapStage {
  id: string;
  name: string;
  topics: { id: string; name: string; atlas?: string[]; items: string[] }[];
}

export interface Roadmap {
  version: 1;
  stages: RoadmapStage[];
  items: RoadmapItem[];
}

export interface LicenceInfo {
  spdx: string;
  url: string;
  attributionRequired: boolean;
  shareAlike: boolean;
  nonCommercial: boolean;
}

export interface Attribution {
  /** "Wikipedia contributors", or the author(s) the source reports. */
  author: string;
  title: string;
  sourceUrl: string;
  /** Pins the exact version we took. */
  revision?: string;
  retrieved: string;
  licence: LicenceInfo;
  /** Always true when we have not changed the text. We never paraphrase. */
  verbatim: true;
}

export interface Part {
  role: Binding["role"];
  adapter: AdapterName;
  title: string;
  /** Plain-text description straight from the source. */
  text?: string;
  /** Short one-line description from the source (e.g. Wikipedia short description). */
  tagline?: string;
  facts?: Record<string, { value: number; unit?: string }[]>;
  /** link: a verified pointer. Title and site come from the page itself; we reproduce none of its content. */
  link?: { url: string; finalUrl: string; status: number; site?: string; group?: string };
  book?: { authors: string[]; year?: number; isbn?: string; publisher?: string };
  attribution: Attribution;
}

export interface CuratedRecord {
  id: string;
  parts: Part[];
}

export interface Problem {
  id: string;
  binding: Binding;
  message: string;
}
