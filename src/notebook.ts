// The notebook vault, read from notebook/**/*.md at build time (the dev server reloads when a note is saved).
import { buildVault } from "./vault";

const files = import.meta.glob("../notebook/**/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
export const vault = buildVault(Object.fromEntries(Object.entries(files).map(([path, text]) => [path.replace(/^\.\.\//, ""), text])));
