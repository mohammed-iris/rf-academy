// Shared animation types and helpers.
export interface Params { mhz: number; heightM: number; lossOhm: number; thetaDeg: number }
export interface Animation {
  views: string[];
  /** Views that can switch between perspective and side camera. */
  cameraViews: number[];
  /** Views that use the direction slider. */
  directionViews: number[];
  setView(i: number): void;
  setPerspective(on: boolean): void;
  tick(dtSeconds: number): void;
  render(): void;
  resize(): void;
}

/** Read a CSS custom property as rgba(), resolving light-dark() through a hidden probe element. */
export function colour(host: HTMLElement) {
  const probe = document.createElement("span");
  probe.style.display = "none";
  host.parentElement!.append(probe);
  const cache = new Map<string, number[]>();
  let theme = "";
  return (name: string, alpha = 1) => {
    const now = document.documentElement.dataset.theme + String(matchMedia("(prefers-color-scheme: dark)").matches);
    if (now !== theme) { cache.clear(); theme = now; }
    let rgb = cache.get(name);
    if (!rgb) { probe.style.color = `var(${name})`; rgb = (getComputedStyle(probe).color.match(/[\d.]+/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number); cache.set(name, rgb); }
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
  };
}
