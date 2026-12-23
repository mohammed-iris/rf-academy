// The two shared typefaces, bundled so that the single file and the framed pages look the same offline.
import serif from "@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2?inline";
import s4 from "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2?inline";
import s5 from "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff2?inline";
import s6 from "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2?inline";

const face = (family: string, weight: string, src: string) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(${src}) format("woff2")}`;
export const FONT_CSS = face("Newsreader", "200 800", serif) + face("IBM Plex Sans", "400", s4) + face("IBM Plex Sans", "500", s5) + face("IBM Plex Sans", "600", s6);
