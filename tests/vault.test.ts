import { describe, expect, it } from "vitest";
import { buildVault, linkify, parseEntry, parseFrontMatter, splitSections } from "../src/vault";

const duck = `---
id: rubber-duck-antenna
title: Rubber duck antenna
path: [3, 4]              # stage and order
range: [136e6, 520e6]
links: ["[[VHF]]", "[[Quarter-wave whip]]"]
tags:
  - rf
  - antenna
---

Intro line.

## Explanation
Short, see [[Thermal noise|noise]] and [[vhf]].

## My notes
See [[How an antenna radiates]].
`;

describe("vault", () => {
  it("parses front matter values, lists and comments", () => {
    const { meta } = parseFrontMatter(duck);
    expect(meta.path).toEqual([3, 4]);
    expect(meta.range).toEqual([136e6, 520e6]);
    expect(meta.links).toEqual(["[[VHF]]", "[[Quarter-wave whip]]"]);
    expect(meta.tags).toEqual(["rf", "antenna"]);
  });
  it("splits sections at level-2 headings", () => {
    const s = splitSections("intro\n## A\none\n## B\ntwo");
    expect(s).toEqual({ "": "intro", A: "one", B: "two" });
  });
  it("collects links from front matter and body once", () => {
    expect(parseEntry("notebook/x.md", duck).links).toEqual(["VHF", "Quarter-wave whip", "Thermal noise", "vhf", "How an antenna radiates"]);
  });
  it("resolves by title, id or file name, case-insensitive, and builds backlinks", () => {
    const v = buildVault({ "notebook/rubber-duck-antenna.md": duck, "notebook/bands/VHF.md": "---\ntitle: VHF\n---\nBand." });
    expect(v.resolve("vhf")?.title).toBe("VHF");
    expect(v.resolve("Rubber duck antenna")?.id).toBe("rubber-duck-antenna");
    expect(v.backlinks("vhf").map((e) => e.id)).toEqual(["rubber-duck-antenna"]);
  });
  it("renders missing links as not written yet, and escapes labels", () => {
    const v = buildVault({ "notebook/VHF.md": "x" });
    expect(linkify("[[VHF]] [[Nope|<b>]]", v)).toBe('<a class="wl" href="#vhf">VHF</a> <span class="wl missing" title="Not written yet">&#60;b&#62;</span>');
  });
});
