import { describe, expect, it } from "vitest";
import { EXPERIMENTS, byFile, fileExperiment } from "../src/experiments";

const raw = import.meta.glob<string>(["../experiments/*.{html,md}", "../docs/mockups/*.html"], { query: "?raw", import: "default", eager: true });
const at = (f: string) => raw[`../experiments/${f}`] ?? raw[`../docs/mockups/${f}`];
const files = EXPERIMENTS.filter((x) => x.file);

describe("Radio Lab catalogue", () => {
  it("has unique ids that do not collide with the Lab's own routes", () => {
    expect(new Set(EXPERIMENTS.map((x) => x.id)).size).toBe(EXPERIMENTS.length);
    for (const r of ["radar", "chain", "tour", "signal", "feed", "antenna", "path", "link-budget"]) expect(fileExperiment(r)).toBeUndefined();
  });
  it("points every entry at a route or an existing file", () => {
    for (const x of EXPERIMENTS) expect(x.page || (x.file && at(x.file)), x.id).toBeTruthy();
  });
  it("has a thumbnail for every entry", () => {
    const thumbs = Object.keys(import.meta.glob("../experiments/thumbs/*.webp"));
    expect(thumbs.map((p) => p.split("/").pop()!.replace(".webp", "")).sort()).toEqual(EXPERIMENTS.map((x) => x.id).sort());
  });
  it("lists every page in experiments/", () => {
    for (const f of Object.keys(raw).filter((p) => p.startsWith("../experiments/")).map((p) => p.split("/").pop()!)) expect(byFile(f), f).toBeDefined();
  });
  it("loads nothing from the network except the fonts and three.js that the viewer swaps out", () => {
    for (const x of files.filter((f) => f.file!.endsWith(".html"))) {
      const rest = at(x.file!).replace(/<link[^>]+fonts\.(googleapis|gstatic)\.com[^>]*>/g, "").replace(/<script[^>]+src="https:\/\/cdnjs[^"]*three\.min\.js"[^>]*><\/script>/, "");
      expect(rest.match(/<(script|link|img|iframe)[^>]+(src|href)="https?:[^"]*"/g), x.id).toBeNull();
    }
  });
});
