import { describe, expect, it } from "vitest";
import { CALCS, calcPage, embedUrl, hex6, RFTOOLS_EMBED, RFTOOLS_PAGE } from "../src/embed";

describe("rftools embed", () => {
  it("converts computed colours to six hex digits", () => {
    expect(hex6("rgb(11, 125, 108)")).toBe("0b7d6c");
    expect(hex6("rgb(126 226 200)")).toBe("7ee2c8");
    expect(hex6("not a colour")).toBeNull();
  });
  it("builds the embed address with theme and accent", () => {
    const u = new URL(embedUrl("dark", "7EE2C8"));
    expect(u.origin + u.pathname).toBe(RFTOOLS_EMBED);
    expect(u.searchParams.get("e_theme")).toBe("dark");
    expect(u.searchParams.get("e_accent")).toBe("7ee2c8");
  });
  it("builds an address for any listed calculator", () => {
    const u = new URL(embedUrl("light", null, "vswr-return-loss"));
    expect(u.pathname).toBe("/embed/vswr-return-loss/");
    expect(CALCS.every((c) => c.path.endsWith(c.id))).toBe(true);
    expect(new Set(CALCS.map((c) => c.id)).size).toBe(CALCS.length);
    expect(calcPage(CALCS[0])).toBe(RFTOOLS_PAGE);
  });
  it("drops an accent that is not six hex digits", () => {
    expect(new URL(embedUrl("light", "zzz")).searchParams.has("e_accent")).toBe(false);
  });
});
