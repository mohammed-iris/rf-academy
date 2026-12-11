import type { Fetch } from "./types.ts";

/** GET JSON politely: one User-Agent we choose, retries on 429/5xx, honours Retry-After. */
export async function getJson(fetchFn: Fetch, url: string, userAgent: string, sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))): Promise<unknown> {
  let wait = 1000;
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetchFn(url, { headers: { "User-Agent": userAgent, Accept: "application/json" } });
    if (res.ok) return res.json();
    if (res.status === 404) throw new Error(`404 ${url}`);
    if (res.status === 429 || res.status >= 500) {
      const ra = Number(res.headers.get("retry-after"));
      await sleep(Number.isFinite(ra) && ra > 0 ? ra * 1000 : wait);
      wait *= 2;
      continue;
    }
    throw new Error(`${res.status} ${url}`);
  }
  throw new Error(`gave up after retries: ${url}`);
}
