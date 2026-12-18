import { describe, expect, it } from "vitest";
import { ATLAS_TREE, layoutTree, mapLinks } from "../src/atlas-tree";
import { LESSONS } from "../src/lessons";

describe("atlas map", () => {
  it("only links to lessons that exist and to routes the app serves", () => {
    for (const h of mapLinks()) {
      const k = h.slice(1);
      expect(LESSONS[k] || ["spectrum", "antennas", "rubber-duck-antenna", "standing-waves", "lab/link-budget"].includes(k) || k.startsWith("band-")).toBeTruthy();
    }
  });
  it("lays out closed branches as single rows and opens them on demand", () => {
    const closed = layoutTree(ATLAS_TREE, new Set());
    expect(closed.rows).toBe(ATLAS_TREE.children!.length);
    const open = layoutTree(ATLAS_TREE, new Set(["links"]));
    expect(open.rows).toBe(closed.rows - 1 + 6);
    const root = open.items[0], rows = open.items.filter((i) => i.parent === root).map((i) => i.row);
    expect(root.row).toBe((rows[0] + rows[rows.length - 1]) / 2);
  });
});
