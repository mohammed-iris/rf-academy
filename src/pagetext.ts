// The text under a simulation (pages/*.md), read at build time.
import { marked } from "marked";
const files = import.meta.glob("../pages/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
export const pageText = (name: string) => marked.parse(files[`../pages/${name}.md`] ?? "", { async: false }) as string;
