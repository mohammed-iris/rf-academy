import { describe, expect, it } from "vitest";
import { checkLink, extractTitle, isVerified, validateReference } from "../src/curate/links.ts";
import type { LinkFetch, RefLink } from "../src/curate/links.ts";

const link: RefLink = { id: "x", section: "site", url: "https://example.org/a", title: "t", publisher: "p", found: "known" };
const reply = (status: number, url: string, body = ""): LinkFetch => async () => ({ ok: status >= 200 && status < 300, status, url, text: async () => body });

describe("reference links", () => {
  it("reads the page title and decodes entities", () => {
    expect(extractTitle("<html><title> A &amp;\n B </title>")).toBe("A & B");
    expect(extractTitle("<p>none</p>")).toBeUndefined();
  });
  it("classifies results", async () => {
    const t = "2026-01-01T00:00:00Z";
    expect((await checkLink(link, reply(200, link.url, "<title>Hi</title>"), "ua", t)).status).toBe("ok");
    expect((await checkLink(link, reply(200, "https://example.org/b"), "ua", t)).status).toBe("redirected");
    expect((await checkLink(link, reply(404, link.url), "ua", t)).status).toBe("dead");
    expect((await checkLink(link, reply(403, link.url), "ua", t)).status).toBe("blocked");
    expect((await checkLink(link, reply(500, link.url), "ua", t)).status).toBe("error");
    const boom: LinkFetch = async () => { throw new Error("ENOTFOUND"); };
    expect((await checkLink(link, boom, "ua", t)).status).toBe("error");
  });
  it("does not trust challenge pages or cross-site redirects", async () => {
    const t = "2026-01-01T00:00:00Z";
    expect((await checkLink(link, reply(200, link.url, "<title>Bot Detection</title>"), "ua", t)).status).toBe("blocked");
    expect((await checkLink(link, reply(200, "https://unblock.other.gov/", "<title>x</title>"), "ua", t)).status).toBe("blocked");
    expect((await checkLink(link, reply(200, "https://www.example.org/a", "<title>x</title>"), "ua", t)).status).toBe("redirected");
  });
  it("counts only ok and redirected as verified", () => {
    expect(isVerified({ id: "x", status: "blocked", checked: "" })).toBe(false);
    expect(isVerified({ id: "x", status: "ok", checked: "" })).toBe(true);
    expect(isVerified(undefined)).toBe(false);
  });
  it("rejects duplicates and non-https", () => {
    expect(validateReference({ version: 1, links: [link, { ...link }, { ...link, id: "y", url: "http://e.org" }] })).toHaveLength(3);
  });
});
