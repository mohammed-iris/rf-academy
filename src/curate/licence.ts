import type { Attribution, LicenceInfo, Part } from "./types.ts";

/** Licences we accept. Anything else is refused until a person adds it here on purpose. */
export const LICENCES: Record<string, LicenceInfo> = {
  "CC0-1.0": { spdx: "CC0-1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/", attributionRequired: false, shareAlike: false, nonCommercial: false },
  "CC-BY-4.0": { spdx: "CC-BY-4.0", url: "https://creativecommons.org/licenses/by/4.0/", attributionRequired: true, shareAlike: false, nonCommercial: false },
  "CC-BY-SA-4.0": { spdx: "CC-BY-SA-4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/", attributionRequired: true, shareAlike: true, nonCommercial: false },
  "CC-BY-NC-SA-4.0": { spdx: "CC-BY-NC-SA-4.0", url: "https://creativecommons.org/licenses/by-nc-sa/4.0/", attributionRequired: true, shareAlike: true, nonCommercial: true },
  /** A link to a public page: we keep only its URL, title and site name, and reproduce none of its content. Not an open licence; the page keeps its own terms. */
  "pointer-only": { spdx: "pointer-only", url: "", attributionRequired: true, shareAlike: false, nonCommercial: false },
  /** Facts about a work (title, author, year, ISBN). Not copyrightable as such; recorded so every part has a licence field. */
  "metadata-facts": { spdx: "metadata-facts", url: "https://openlibrary.org/developers/api", attributionRequired: true, shareAlike: false, nonCommercial: false },
};

export function licence(spdx: string): LicenceInfo {
  const l = LICENCES[spdx];
  if (!l) throw new Error(`Licence "${spdx}" is not on the allow-list (src/curate/licence.ts)`);
  return l;
}

/** One credit line, as shown under the text and on the Credits page. */
export function creditLine(a: Attribution): string {
  const rev = a.revision ? `, revision ${a.revision}` : "";
  return `${a.author}, "${a.title}"${rev}. ${a.sourceUrl}. Licence: ${a.licence.spdx} (${a.licence.url}). Retrieved ${a.retrieved.slice(0, 10)}. Used unchanged.`;
}

/** Share-alike and non-commercial parts are legal to show side by side as long as each keeps its own licence and credit; they must never be merged into one text. */
export function licenceSummary(parts: Part[]): { shareAlike: boolean; nonCommercial: boolean; spdx: string[] } {
  return {
    shareAlike: parts.some((p) => p.attribution.licence.shareAlike),
    nonCommercial: parts.some((p) => p.attribution.licence.nonCommercial),
    spdx: [...new Set(parts.map((p) => p.attribution.licence.spdx))],
  };
}
