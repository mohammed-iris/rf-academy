import { describe, expect, it } from "vitest";
import { find, siteRoot, type Hit } from "../src/site";

describe("shared frame", () => {
  it("uses root-relative links beside the main site and absolute ones elsewhere", () => {
    expect(siteRoot("/rf-academy/")).toBe("");
    expect(siteRoot("/rf-academy")).toBe("");
    for (const p of ["/", "/home/iris/rf-academy.html", "/rf-academy-old/"]) expect(siteRoot(p)).toBe("https://mohammed-iris.github.io");
  });
  it("finds pages by every word, titles first", () => {
    const index: Hit[] = [{ title: "Matched filter", where: "Radar", href: "#a", words: "chirp echoes" }, { title: "Chirp and pulse compression", where: "Radar", href: "#b", words: "range" }];
    expect(find(index, "chirp").map((h) => h.href)).toEqual(["#b", "#a"]);
    expect(find(index, "radar filter").map((h) => h.href)).toEqual(["#a"]);
    expect(find(index, "  ")).toEqual([]);
    expect(find(index, "antenna")).toEqual([]);
  });
});
