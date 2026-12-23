// Small "seen this hint already" flags, kept in the browser.
const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* private mode: fine */ } },
};

export const seen = (k: string) => store.get(`rc-seen-${k}`) === "1";
export const markSeen = (k: string) => store.set(`rc-seen-${k}`, "1");
