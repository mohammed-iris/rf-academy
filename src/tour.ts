// Guided tour: a spotlight on one element at a time, one plain sentence, and (often) one thing to do.
// Words for the bench tour live here because they point at controls; story words stay in the vault.

export interface Step { sel: string; title: string; text: string; /** wait for this event on the element before moving on */ wait?: "click" | "input" | "pointerup"; }

const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* private mode: fine */ } },
};

/** Beginner (plain names first, advanced settings folded away) or engineer (everything). */
export function mode(): "beginner" | "engineer" { return store.get("rc-mode") === "engineer" ? "engineer" : "beginner"; }
export function setMode(m: "beginner" | "engineer") {
  store.set("rc-mode", m);
  document.documentElement.classList.toggle("mode-engineer", m === "engineer");
  document.documentElement.classList.toggle("mode-beginner", m === "beginner");
  dispatchEvent(new CustomEvent("rc-mode", { detail: m }));
}
export const seen = (k: string) => store.get(`rc-seen-${k}`) === "1";
export const markSeen = (k: string) => store.set(`rc-seen-${k}`, "1");

export const BENCH_TOUR: Step[] = [
  { sel: ".bx-chain", title: "A radio link, left to right", text: "Your Wi-Fi router makes a signal, sends it down a cable to the antenna, the antenna throws it into the room, and your phone catches it. Each box is one of those steps." },
  { sel: '[data-stage="signal"]', title: "Start with the signal", text: "Click Signal to choose what the radio sends.", wait: "click" },
  { sel: '[data-carrier="wifi24"]', title: "Pick Wi-Fi", text: "Click Wi-Fi 2.4. That is the frequency your home router uses: 2.4 billion waves every second, each 12.5 cm long.", wait: "click" },
  { sel: ".bx-view", title: "The wave leaving the antenna", text: "The orange lines are the electric field E: loops that break away from the wire and travel outward. The blue loops are the magnetic field H circling the wire. Violet arrows show where the power flows, and the glow where it is strongest on average: sideways, not straight up. Drag to turn it." },
  { sel: '[data-stage="feed"]', title: "Now the cable", text: "Click Feed Line. The camera moves to the cable between the radio and the antenna.", wait: "click" },
  { sel: ".bx-head", title: "How much bounces back", text: "If the antenna does not match the cable, part of the power bounces back. VSWR 1.46 : 1 means about 96% gets through. 1 : 1 would be perfect." },
  { sel: '#bx-r', title: "Try a bad antenna", text: "Drag this slider far to the right. The bounce-back grows and the dot between the boxes turns amber or red.", wait: "pointerup" },
  { sel: '[data-stage="path"]', title: "Across the room", text: "Click Path & Receiver to follow the signal to your phone.", wait: "click" },
  { sel: "#bx-logm", title: "Walk away from the router", text: "Drag the distance to the right. With one office wall, Wi-Fi gives up somewhere around 400 m in this model; real homes lose it sooner.", wait: "pointerup" },
  { sel: ".bx-tools", title: "You have the whole chain", text: "Hover any value to see what it means and the formula behind it. Story chapter 1 explains why a wave leaves the antenna at all. Switch to Engineer in the top bar for every setting." },
];

/** Run a tour. Resolves when it ends; the returned function closes it early. */
export function runTour(steps: Step[], onEnd: () => void = () => {}): () => void {
  let i = 0, cleanupStep = () => {};
  const shade = document.createElement("div"); shade.className = "tour-spot";
  const card = document.createElement("div"); card.className = "tour-card"; card.setAttribute("role", "dialog"); card.setAttribute("aria-live", "polite");
  document.body.append(shade, card);
  const end = () => { cleanupStep(); shade.remove(); card.remove(); removeEventListener("resize", place); removeEventListener("keydown", key); onEnd(); };
  const key = (e: KeyboardEvent) => { if (e.key === "Escape") end(); };
  addEventListener("keydown", key);
  function place() {
    const s = steps[i], t = document.querySelector<HTMLElement>(s.sel);
    if (!t) { shade.style.cssText = "inset:50% 50% 50% 50%"; card.style.cssText = "left:50%;top:40%;transform:translateX(-50%)"; return; }
    const r = t.getBoundingClientRect(), pad = 6;
    Object.assign(shade.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + 2 * pad}px`, height: `${r.height + 2 * pad}px` });
    const cw = Math.min(340, innerWidth - 24), below = r.bottom + 14 + 200 < innerHeight;
    let left = Math.min(Math.max(12, r.left), innerWidth - cw - 12), top = below ? r.bottom + 14 : Math.max(12, r.top - 14 - card.offsetHeight);
    if (r.height > innerHeight * 0.5) { top = Math.max(12, r.top + 16); left = Math.min(innerWidth - cw - 12, r.left + 16); }
    Object.assign(card.style, { left: `${left}px`, top: `${top}px`, width: `${cw}px`, transform: "" });
  }
  function show() {
    cleanupStep();
    const s = steps[i], t = document.querySelector<HTMLElement>(s.sel);
    t?.scrollIntoView({ block: "nearest" });
    card.innerHTML = `<div class="tour-n">Step ${i + 1} of ${steps.length}</div><h3></h3><p></p>
      <div class="tour-b"><button class="btn sm" data-t="skip">Skip tour</button><span></span>${i ? '<button class="btn sm" data-t="back">Back</button>' : ""}<button class="btn sm tour-next" data-t="next">${s.wait ? "Skip this step" : i === steps.length - 1 ? "Finish" : "Next"}</button></div>`;
    card.querySelector("h3")!.textContent = s.title; card.querySelector("p")!.textContent = s.text;
    card.querySelectorAll<HTMLButtonElement>("[data-t]").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.t === "skip") end(); else if (b.dataset.t === "back") { i--; show(); } else go();
    }));
    requestAnimationFrame(place);
    if (s.wait && t) {
      const fn = () => setTimeout(go, s.wait === "click" ? 250 : 900);
      t.addEventListener(s.wait, fn, { once: true });
      cleanupStep = () => t.removeEventListener(s.wait!, fn);
    } else cleanupStep = () => {};
    card.querySelector<HTMLButtonElement>(".tour-next")?.focus({ preventScroll: true });
  }
  function go() { if (i >= steps.length - 1) end(); else { i++; setTimeout(show, 60); } }
  addEventListener("resize", place);
  show();
  return end;
}
