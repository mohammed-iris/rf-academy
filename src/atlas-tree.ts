// The Atlas map: one tree from "Radio" down to the things you can open. Structure only; the words live in the vault.
// A leaf with an href opens something that exists today; a leaf without one is a planned topic, drawn dashed.
// The curated-content framework will fill the planned leaves; this tree is where they will hang.
import { BANDS } from "./spectrum-data";

export interface MapNode { id: string; label: string; href?: string; note?: string; children?: MapNode[] }

export const ATLAS_TREE: MapNode = {
  id: "radio", label: "Radio", children: [
    { id: "spectrum", label: "Spectrum and bands", note: "From 3 kHz to 300 GHz",
      children: [{ id: "ruler", label: "The whole spectrum, zoomable", href: "#spectrum" }, ...BANDS.map((b) => ({ id: `band-${b.name.toLowerCase()}`, label: `${b.name} · ${b.about.split(",")[0]}`, href: `#band-${b.name.toLowerCase()}` }))] },
    { id: "blocks", label: "Inside a radio", note: "Transmitter and receiver blocks", children: [
      { id: "osc", label: "Oscillator" }, { id: "mixer", label: "Mixer" }, { id: "pa", label: "Power amplifier" },
      { id: "lna", label: "Low-noise amplifier" }, { id: "filter", label: "Filters" }, { id: "detector", label: "Demodulator" }] },
    { id: "antennas", label: "Antennas", note: "Where the circuit becomes a wave", children: [
      { id: "rubber-duck-antenna", label: "Rubber duck antenna", href: "#rubber-duck-antenna" }, { id: "dipole", label: "Dipole and monopole lessons", href: "#antennas" }, { id: "patch", label: "Patch and dish" }] },
    { id: "lines", label: "Lines and matching", note: "Getting the power there", children: [
      { id: "standing-waves", label: "Standing waves and VSWR", href: "#standing-waves" }, { id: "smith", label: "Smith chart" }] },
    { id: "links", label: "Radio links", note: "How the parts change with the carrier", children: [
      { id: "mw", label: "MW and FM broadcasting" }, { id: "mobile", label: "Mobile networks" }, { id: "wifi", label: "Wi-Fi", href: "#wifi" }, { id: "wifi-link-budget", label: "Wi-Fi link budget and SNR", href: "#lab/link-budget" },
      { id: "microwave", label: "Microwave point to point", href: "#microwave" }, { id: "satellite", label: "Satellite", href: "#satellite" }] },
  ],
};

/** Every node that has a link. */
export function mapLinks(n: MapNode = ATLAS_TREE): string[] { return [...(n.href ? [n.href] : []), ...(n.children ?? []).flatMap((c) => mapLinks(c))]; }

/** Tidy left-to-right layout: leaves take equal rows, a parent sits at the middle of its children. */
export interface Placed { node: MapNode; depth: number; row: number; parent?: Placed }
export function layoutTree(root: MapNode, open: ReadonlySet<string>): { items: Placed[]; rows: number } {
  const items: Placed[] = []; let row = 0;
  const walk = (n: MapNode, depth: number, parent?: Placed): Placed => {
    const p: Placed = { node: n, depth, row: 0, parent }; items.push(p);
    const kids = depth === 0 || open.has(n.id) ? n.children ?? [] : [];
    if (!kids.length) { p.row = row++; return p; }
    const placed = kids.map((c) => walk(c, depth + 1, p));
    p.row = (placed[0].row + placed[placed.length - 1].row) / 2; return p;
  };
  walk(root, 0);
  return { items, rows: row };
}
