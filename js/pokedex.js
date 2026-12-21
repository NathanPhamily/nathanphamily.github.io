// Projects as a Pokédex: the projects listed down one side and the chosen entry beside it.
// It's built from the page's own list, which is left as it is if anything here goes wrong
// (and with no JavaScript at all). The list works like tabs: arrow keys move through it
import { showSprite, stopSprites } from "./dex-sprite.js";

const list = document.querySelector("ul.projects");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const narrow = window.matchMedia("(max-width: 720px)");
const horizontal = window.matchMedia("(min-width: 721px) and (max-width: 1020px)");

// Each entry's picture: what it's drawn from, and what it's called for screen readers
const board = document.querySelector("[data-board]");
const boardLayer = () => (board && board.dataset.showing) || "top";
const SPRITES = {
  caleb: () => ({ kind: "photo", src: "assets/caleb-photo.webp", label: "The CALEB build: breadboards, an Arduino and ultrasonic sensors." }),
  thermistordaq: () => ({ kind: "photo", src: `assets/thermistordaq-${boardLayer()}.webp`, label: `The ThermistorDAQ board's ${boardLayer()} copper.` }),
  "this-pond": () => ({ kind: "pond", label: "WOOPER in a small pond, drawn live by the same ASCII renderer as the homepage." }),
};

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// Reading each entry and making its tab, without touching the page yet
function read() {
  const rows = [...list.querySelectorAll(":scope > li.project")];
  if (!rows.length) throw new Error("no projects");
  return rows.map((li) => {
    const soon = li.classList.contains("project--soon"), key = soon ? "next" : li.id;
    const h2 = li.querySelector("h2"), org = h2.querySelector(".project__org");
    if (!key || !h2) throw new Error("an entry is missing its id or name");
    const name = [...h2.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
    const no = li.querySelector(".project__no").textContent.trim().replace(/^No\./, "");
    const tab = el("button", "dexlist__tab");
    Object.assign(tab, { type: "button", id: "tab-" + key, tabIndex: -1 });
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", "false");
    const top = el("span", "dexlist__top");
    top.append(el("span", "dexlist__no", no), el("span", "dexlist__name", name));
    tab.append(top, el("span", "dexlist__line", org ? org.textContent.trim() : li.querySelector(".project__meta").textContent.trim()));
    const row = el("div", "dexlist__row");
    row.setAttribute("role", "presentation");
    row.append(tab);
    return { li, key, soon, tab, row, panel: soon ? "dex-next-panel" : li.id };
  });
}

function build() {
  const items = read();
  const tablist = el("div", "dexlist");
  tablist.setAttribute("role", "tablist");
  const orient = () => tablist.setAttribute("aria-orientation", horizontal.matches ? "horizontal" : "vertical");
  orient();
  horizontal.addEventListener("change", orient);
  tablist.setAttribute("aria-label", "Projects");
  const head = el("p", "dexlist__head", `POKÉDEX · ${items.filter((i) => !i.soon).length} seen`);
  head.setAttribute("aria-hidden", "true");
  tablist.append(head, ...items.map((i) => i.row));
  const screen = el("div", "dexscreen");

  // Putting it on the page, undoing every step if any of them fails
  const undo = [];
  try {
    const before = list.previousSibling, parent = list.parentNode;
    parent.insertBefore(screen, list);
    screen.append(tablist, list);
    undo.push(() => { parent.insertBefore(list, before ? before.nextSibling : parent.firstChild); screen.remove(); });
    for (const i of items) {
      const { li, tab } = i, hadId = li.id;
      if (!hadId) li.id = i.panel;
      li.setAttribute("role", "tabpanel");
      li.setAttribute("aria-labelledby", tab.id);
      // (an entry with nothing to focus in it can be focused itself, so Tab still reaches it)
      if (!li.querySelector("a[href], input, select, textarea, [tabindex], button:not(.project__open)")) li.tabIndex = 0;
      tab.setAttribute("aria-controls", li.id);
      undo.push(() => { if (!hadId) li.removeAttribute("id"); li.removeAttribute("role"); li.removeAttribute("aria-labelledby"); li.removeAttribute("tabindex"); li.hidden = false; li.classList.remove("is-open"); });
      // (its baby moves into the list, as the row's icon)
      const baby = li.querySelector(".hatchling");
      if (baby) {
        baby.dataset.for = li.id;
        i.row.append(baby);
        undo.push(() => { li.insertBefore(baby, li.querySelector(".dex")); delete baby.dataset.for; });
      }
      // (the picture goes under the entry's name and types, above everything else)
      if (SPRITES[i.key]) {
        const stage = el("div", "dexstage");
        if (SPRITES[i.key]().kind === "photo") {
          const photo = el("img");
          photo.decoding = "async";
          stage.append(photo);
          if (i.key === "caleb") {
            const labels = el("div", "signal-path");
            labels.setAttribute("aria-hidden", "true");
            for (const [step, part] of [["Sense", "Sensors"], ["Board", "Arduino"], ["Vote", "Logic"]]) {
              const label = el("span", null, part);
              label.append(el("strong", null, step));
              labels.append(label);
            }
            const description = el("span", "sr-only", "Right to left: ultrasonic sensors, Arduino board, and breadboard logic for comparison and voting.");
            description.id = "caleb-components";
            photo.setAttribute("aria-describedby", description.id);
            stage.append(labels, description);
          }
        } else {
          const canvas = el("canvas");
          stage.setAttribute("role", "img");
          canvas.setAttribute("aria-hidden", "true");
          stage.append(canvas);
        }
        li.querySelector(".project__meta").after(stage);
        i.stage = stage;
        undo.push(() => stage.remove());
        // (measured results come straight under the picture, as base stats: a bar for each percentage)
        const results = li.querySelector(".project__results");
        if (results) {
          const home = results.nextSibling, before = results.innerHTML;
          stage.after(results);
          for (const dd of results.querySelectorAll("dd")) {
            const fig = el("span", "dexfig");
            fig.append(...dd.childNodes);
            const pct = parseFloat(fig.textContent.match(/^\s*\d+(?:\.\d+)?%/)?.[0]);
            if (pct >= 0) {
              const bar = el("span", "dexbar"), fill = el("i");
              bar.setAttribute("aria-hidden", "true");
              fill.style.width = Math.min(100, pct) + "%";
              bar.append(fill);
              dd.append(bar);
            }
            dd.append(fig);
          }
          undo.push(() => { results.innerHTML = before; li.insertBefore(results, home); });
        }
      }
      // (the ??? entry's picture is its egg, moved up into a stage of its own; it's aria-hidden,
      // and the entry already says it's still in the egg)
      const egg = i.soon && li.querySelector("pre.egg[data-egg]");
      if (egg) {
        const stage = el("div", "dexstage dexstage--egg"), home = egg.parentNode, next = egg.nextSibling;
        li.querySelector(".project__meta").after(stage);
        stage.append(egg);
        undo.push(() => { home.insertBefore(egg, next); stage.remove(); });
      }
      const dex = li.querySelector(".dex");
      if (dex) { const was = dex.inert; dex.inert = false; undo.push(() => { dex.inert = was; }); }
    }
    // (its items are tab panels now, so it isn't read out as a list)
    list.setAttribute("role", "none");
    undo.push(() => list.removeAttribute("role"));
    list.classList.add("is-dex");
    undo.push(() => list.classList.remove("is-dex"));
  } catch (err) {
    teardown(undo);
    throw err;
  }
  undoSetup = undo;
  return items;
}

let items = [], current = null, undoSetup = null;
function teardown(undo) {
  for (const u of undo.reverse()) { try { u(); } catch { /* keep undoing */ } }
}

// Choosing an entry. "chosen" means someone picked it (a click, Enter, or a link to it),
// not just the first one shown or one passed with the arrow keys
function select(item, { chosen = false, focus = false, scroll = false, hash = true, quiet = false } = {}) {
  const prev = current;
  current = item;
  for (const i of items) {
    const on = i === item;
    i.tab.setAttribute("aria-selected", String(on));
    i.tab.tabIndex = on ? 0 : -1;
    i.li.hidden = !on;
    i.li.classList.toggle("is-open", on);
  }
  if (!quiet) {
    if (prev && prev !== item) prev.li.dispatchEvent(new CustomEvent("dex:deselect"));
    item.li.dispatchEvent(new CustomEvent("dex:select", { detail: { chosen } }));
  }
  if (item.stage) showSprite(item.stage, SPRITES[item.key]());
  else stopSprites();
  if (focus) item.tab.focus();
  if (hash) history.replaceState(null, "", item.soon ? location.pathname + location.search : "#" + item.key);
  // (on a phone the entry is below the list, so choosing one goes to it; at any width,
  // choosing one while scrolled past its top goes back up to its name)
  if ((scroll && narrow.matches) || ((scroll || focus) && item.li.getBoundingClientRect().top < 0)) {
    item.li.querySelector("h2").scrollIntoView({ block: "start", behavior: reduceMotion.matches ? "auto" : "smooth" });
  }
}

// Arriving at #its-id (or following a link to one) chooses it
function fromHash(quiet = false) {
  let id = "";
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* a mangled link names nothing */ }
  const item = id && items.find((i) => !i.soon && i.key === id);
  if (item) select(item, { chosen: true, hash: false, quiet });
  return !!item;
}

if (list) {
  try {
    items = build();
    for (const i of items) {
      i.tab.addEventListener("click", (event) => {
        select(i, { chosen: true, scroll: true });
        if (narrow.matches && event.detail === 0) {
          const heading = i.li.querySelector("h2");
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      });
      i.li.addEventListener("dex:choose", () => select(i, { chosen: true, scroll: true }));
    }
    items[0].tab.closest("[role=tablist]").addEventListener("keydown", (e) => {
      const at = items.findIndex((i) => i.tab === document.activeElement);
      if (at < 0) return;
      const n = items.length;
      const [next, previous] = horizontal.matches ? ["ArrowRight", "ArrowLeft"] : ["ArrowDown", "ArrowUp"];
      const to = { [next]: (at + 1) % n, [previous]: (at - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      select(items[to], { focus: true });
    });
    // The first entry is shown at once, and announced once the other scripts (the babies)
    // are listening, so a link straight to a project still hatches its egg
    const linked = fromHash(true);
    if (!linked) select(items[0], { hash: false, quiet: true });
    // (a reload or a step back isn't a choice, so the address an earlier visit left doesn't hatch anything)
    const nav = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
    const arrived = linked && (!nav || nav.type === "navigate");
    const announce = () => current.li.dispatchEvent(new CustomEvent("dex:select", { detail: { chosen: arrived } }));
    // (module scripts run while the page is "interactive", just before DOMContentLoaded)
    if (document.readyState === "complete") announce();
    else document.addEventListener("DOMContentLoaded", announce, { once: true });
    window.addEventListener("hashchange", () => fromHash());
    // (the board's picture follows the board explorer's Top/Bottom copper switch)
    if (board) board.addEventListener("boardlayer", () => {
      const i = items.find((x) => x.key === "thermistordaq");
      if (i && i.stage && i === current) showSprite(i.stage, SPRITES.thermistordaq());
    });
  } catch (err) {
    console.warn("The Pokédex view couldn't be set up, so the plain list stays.", err);
    if (undoSetup) teardown(undoSetup);
    stopSprites();
    items = []; current = null;
  }
}
