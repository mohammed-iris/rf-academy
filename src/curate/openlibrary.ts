import { getJson } from "./http.ts";
import { licence } from "./licence.ts";
import type { Fetch, Part } from "./types.ts";

interface Doc { title?: string; author_name?: string[]; first_publish_year?: number; publisher?: string[]; key?: string }

/** Book facts by ISBN from Open Library: title, authors, year. Facts only; no cover images (their licences vary). */
export async function openLibraryBook(isbn: string, fetchFn: Fetch, ua: string, now: string): Promise<Part> {
  const url = `https://openlibrary.org/search.json?isbn=${encodeURIComponent(isbn)}&fields=key,title,author_name,first_publish_year,publisher&limit=1`;
  const json = (await getJson(fetchFn, url, ua)) as { docs?: Doc[] };
  const d = json.docs?.[0];
  if (!d?.title) throw new Error(`Open Library: no book for ISBN ${isbn}`);
  return {
    role: "book",
    adapter: "openlibrary",
    title: d.title,
    book: { authors: d.author_name ?? [], year: d.first_publish_year, isbn, publisher: d.publisher?.[0] },
    attribution: {
      author: "Open Library contributors",
      title: d.title,
      sourceUrl: d.key ? `https://openlibrary.org${d.key}` : "https://openlibrary.org",
      retrieved: now,
      licence: licence("metadata-facts"),
      verbatim: true,
    },
  };
}
