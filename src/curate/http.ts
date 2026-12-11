import type { Fetch } from "./types.ts";

/** GET JSON politely: one User-Agent we choose, retries on 429/5xx, honours Retry-After. */
type Res = Awaited<ReturnType<Fetch>>;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getJson(fetchFn: Fetch, url: string, userAgent: string, sleep = pause): Promise<unknown> {
  return (await request(fetchFn, url, userAgent, "application/json", sleep)).json();
}

/** GET a page as text, same politeness. */
export async function getPage(fetchFn: Fetch, url: string, userAgent: string, sleep = pause): Promise<{ res: Res; html: string }> {
  const res = await request(fetchFn, url, userAgent, "text/html,*/*;q=0.5", sleep);
  return { res, html: (await res.text()).slice(0, 200_000) };
}

async function request(fetchFn: Fetch, url: string, userAgent: string, accept: string, sleep: (ms: number) => Promise<unknown>): Promise<Res> {
  let wait = 1000;
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetchFn(url, { headers: { "User-Agent": userAgent, Accept: accept } });
    if (res.ok) return res;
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
