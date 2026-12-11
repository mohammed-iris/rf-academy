// Atlas data: the hand-written tree (structure) joined to the fetched records (sourced text) and checked links.
// Nothing here writes prose. If a node has no record, the views say so.
import treeJson from "../../curation/atlas.tree.json";
import refJson from "../curated/reference.json";
import { isVerified, type LinkCheck, type RefLink, type ReferenceFile } from "../curate/links";
import type { AtlasNode, AtlasTree, BlockType, CuratedRecord, Part, UseFamily } from "../curate/types";

export const TREE = treeJson as unknown as AtlasTree;
export const NODES = TREE.nodes;
export const byId = new Map(NODES.map((n) => [n.id, n]));
export const node = (id: string) => byId.get(id);
export const bands = NODES.filter((n) => n.kind === "band");
export const uses = NODES.filter((n) => n.kind === "use");
export const childrenOf = (id: string) => NODES.filter((n) => n.parent === id);

/** Node ids contain "/", which the hash cannot carry cleanly: use "." there. */
export const toHash = (id: string) => id.replace("/", ".");
export const fromHash = (s: string) => s.replace(".", "/");

const files = import.meta.glob("../curated/atlas/**/*.json", { eager: true, import: "default" }) as Record<string, CuratedRecord>;
const RECORDS = new Map<string, CuratedRecord>();
for (const [path, rec] of Object.entries(files)) RECORDS.set(path.replace("../curated/atlas/", "").replace(/\.json$/, "") === "spectrum" ? "spectrum" : path.replace("../curated/atlas/", "").replace(/\.json$/, ""), rec);

export const record = (id: string) => RECORDS.get(id);
export const part = (id: string, role: Part["role"]) => record(id)?.parts.find((p) => p.role === role);
export type Status = "text" | "pending" | "none";
/** text = we hold sourced text; pending = bound to a source but not fetched yet; none = nothing bound. */
export function status(n: AtlasNode): Status {
  if (part(n.id, "summary")) return "text";
  return n.bindings.some((b) => b.role === "summary") ? "pending" : "none";
}
export const bindingOf = (n: AtlasNode) => n.bindings.find((b) => b.role === "summary");

// Structure queries -------------------------------------------------------------------------------------------------
export const FAMILIES: Record<UseFamily, { label: string; colour: string }> = {
  broadcast: { label: "Broadcast", colour: "#a3b53a" }, data: { label: "Mobile and data", colour: "#4f8df0" }, nav: { label: "Navigation and radar", colour: "#d9648f" },
  sat: { label: "Satellite", colour: "#2fb585" }, link: { label: "Fixed links", colour: "#8f98a3" }, hobby: { label: "Safety and hobby", colour: "#d9962f" },
};
export const BLOCK_TYPES: Record<BlockType, { label: string; colour: string; icon: string }> = {
  source: { label: "Source", colour: "#2fb56a", icon: "M2 10c3-9 5-9 8 0s5 9 8 0 5-9 8 0" },
  modulator: { label: "Modulator", colour: "#d9649f", icon: "M2 10h6M8 3l3 14M11 3l3 14M14 10h6M20 10c2-6 4-6 6 0" },
  mixer: { label: "Mixer", colour: "#c9a21a", icon: "M14 2a8 8 0 1 0 .01 0zM9 6l10 8M19 6L9 14" },
  amplifier: { label: "Amplifier", colour: "#d9534a", icon: "M4 2v16l20-8z" },
  filter: { label: "Filter", colour: "#4a86d9", icon: "M1 17h5c3 0 3-14 8-14s5 14 8 14h5" },
  antenna: { label: "Antenna", colour: "#7b8794", icon: "M14 19V8M14 8L6 2M14 8L22 2M14 12L9 7M14 12L19 7" },
  converter: { label: "Converter", colour: "#8aa832", icon: "M2 18h5v-5h5V8h5V3h5" },
};
export const familyOf = (n: AtlasNode) => FAMILIES[n.family ?? "data"];
/** Components a use needs, grouped by the block they vary (or the system, for whole architectures). */
export function needs(useId: string): Map<string, AtlasNode[]> {
  const m = new Map<string, AtlasNode[]>(), u = node(useId);
  for (const e of u?.edges ?? []) { const c = node(e.to); if (c?.parent) m.set(c.parent, [...(m.get(c.parent) ?? []), c]); }
  return m;
}
export const compsOf = (u: AtlasNode) => (u.edges ?? []).map((e) => node(e.to)).filter((x): x is AtlasNode => !!x);
export const usersOf = (compId: string) => uses.filter((u) => (u.edges ?? []).some((e) => e.to === compId));
export const blockTypeOf = (n: AtlasNode): BlockType | undefined => n.type ?? (n.parent ? node(n.parent)?.type : undefined);

// Reference links ---------------------------------------------------------------------------------------------------
const ref = refJson as unknown as ReferenceFile & { checks?: LinkCheck[] };
const CHECKS = new Map((ref.checks ?? []).map((c) => [c.id, c]));
export interface RefItem { link: RefLink; check?: LinkCheck; verified: boolean }
export const references: RefItem[] = ref.links.map((link) => { const check = CHECKS.get(link.id); return { link, check, verified: isVerified(check) }; });
export const referencesFor = (atlasId: string) => references.filter((r) => r.link.atlas?.includes(atlasId));
export const SECTION_LABEL: Record<string, string> = { video: "Videos", textbook: "Textbooks", course: "Courses", glossary: "Glossary", standard: "Standards", regulation: "Regulations by country", vendor: "Vendors and products", site: "Articles and sites" };
export const SECTION_ORDER = ["video", "course", "textbook", "glossary", "standard", "regulation", "vendor", "site"];
