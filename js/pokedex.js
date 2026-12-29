// Projects as a Pokédex: the projects down one side and the chosen one on the screen beside them,
// a page at a time, with a tab for each page. It's built from the page's own list, which is left as
// it is if anything here goes wrong (and with no JavaScript at all). Both rows of tabs take arrow
// keys. Other scripts hear "dex:select" and "dex:deselect" on an entry, and "dex:page" on a page
import { showPond, stopPond } from "./dex-sprite.js?v=1232";
import { bit } from "./bits.js?v=1240";

const list = document.querySelector("ul.projects");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const narrow = window.matchMedia("(max-width: 720px)");
const across = window.matchMedia("(max-width: 1020px)");

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const button = (cls, text) => { const b = el("button", cls, text); b.type = "button"; return b; };
const tabOf = (cls, id, panel, text) => {
  const t = button(cls, text);
  t.id = id; t.tabIndex = -1;
  t.setAttribute("role", "tab");
  t.setAttribute("aria-selected", "false");
  t.setAttribute("aria-controls", panel);
  return t;
};
// ("How it works" is #its-id/how, "The layout" is #its-id/layout)
const slug = (name) => name.toLowerCase().replace(/^the /, "").split(" ")[0];

// Reading each entry and making its tabs, without touching the page yet
function read() {
  const rows = [...list.querySelectorAll(":scope > li.project")];
  if (!rows.length) throw new Error("no projects");
  return rows.map((li) => {
    const h2 = li.querySelector("h2"), pages = [...li.querySelectorAll(":scope > .entry__page")];
    if (!li.id || !h2 || !pages.length) throw new Error("an entry is missing its id, name or pages");
    const name = h2.firstChild.textContent.trim(), tab = tabOf("dexlist__tab", "tab-" + li.id, li.id);
    tab.append(el("span", "dexlist__no", li.querySelector(".project__no").textContent.trim()), el("span", "dexlist__name", name),
      el("span", "dexlist__line", h2.querySelector(".project__org").textContent.trim()));
    const row = el("div", "dexlist__row");
    row.setAttribute("role", "presentation");
    row.append(tab);
    return { li, key: li.id, name, tab, row, at: 0, pages: pages.map((page) => {
      const key = slug(page.dataset.page), id = `${li.id}-${key}`;
      return { page, key, id, tab: tabOf("entry__tab", "tab-" + id, id, page.dataset.page) };
    }) };
  });
}

function build() {
  const items = read(), undo = [];
  const tablist = el("div", "dexlist");
  tablist.setAttribute("role", "tablist");
  tablist.setAttribute("aria-label", "Projects");
  const orient = () => tablist.setAttribute("aria-orientation", across.matches ? "horizontal" : "vertical");
  orient();
  across.addEventListener("change", orient);
  tablist.append(...items.map((i) => i.row));
  const screen = el("div", "dexscreen");

  // Putting it on the page, undoing every step if any of them fails
  try {
    const before = list.previousSibling, parent = list.parentNode;
    parent.insertBefore(screen, list);
    screen.append(tablist, list);
    undo.push(() => { parent.insertBefore(list, before ? before.nextSibling : parent.firstChild); screen.remove(); });
    items.forEach((i, n) => {
      const { li, tab } = i;
      li.setAttribute("role", "tabpanel");
      li.setAttribute("aria-labelledby", tab.id);
      undo.push(() => { li.removeAttribute("role"); li.removeAttribute("aria-labelledby"); li.hidden = false; li.classList.remove("is-open"); });
      // (its baby moves into the list, beside its name)
      const baby = li.querySelector(".hatchling"), home = baby.nextSibling;
      baby.dataset.for = li.id;
      i.row.prepend(baby);
      undo.push(() => { li.insertBefore(baby, home); delete baby.dataset.for; });
      // Its pages share one place on the screen, so the tabs under them stay put
      const tabs = el("div", "entry__tabs"), stack = el("div", "entry__pages");
      tabs.setAttribute("role", "tablist");
      tabs.setAttribute("aria-label", i.name + " pages");
      tabs.append(...i.pages.map((p) => p.tab));
      for (const p of i.pages) {
        p.page.id = p.id;
        p.page.setAttribute("role", "tabpanel");
        p.page.setAttribute("aria-labelledby", p.tab.id);
        undo.push(() => { p.page.removeAttribute("id"); p.page.removeAttribute("role"); p.page.removeAttribute("aria-labelledby"); p.page.removeAttribute("tabindex"); p.page.classList.remove("is-on"); });
      }
      const step = (to, word) => {
        const b = button("entry__step"), o = items[to];
        b.append(el("span", "entry__way", word), el("span", null, o.name));
        b.setAttribute("aria-label", `${word} project: ${o.name}`);
        b.addEventListener("click", () => show(o, () => select(o, { chosen: true, scroll: true })));
        return b;
      };
      const steps = el("div", "entry__steps"), N = items.length;
      steps.append(step((n + N - 1) % N, "Previous"), step((n + 1) % N, "Next"));
      li.append(tabs, stack, steps);
      stack.append(...i.pages.map((p) => p.page));
      undo.push(() => { li.append(...i.pages.map((p) => p.page)); tabs.remove(); stack.remove(); steps.remove(); });
    });
    // (its items are tab panels now, so it isn't read out as a list)
    list.setAttribute("role", "none");
    list.classList.add("is-dex");
    undo.push(() => { list.removeAttribute("role"); list.classList.remove("is-dex"); });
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

const FOCUSABLE = "a[href], input, select, textarea, [tabindex], button:not([hidden])";
const address = (item) => "#" + item.key + (item.at ? "/" + item.pages[item.at].key : "");

// Turning an entry to one of its pages. "chosen" is someone asking for it, as below
function turn(item, at, { chosen = false, focus = false, hash = true } = {}) {
  item.at = at;
  item.pages.forEach((p, n) => {
    const on = n === at;
    p.tab.setAttribute("aria-selected", String(on));
    p.tab.tabIndex = on ? 0 : -1;
    p.page.classList.toggle("is-on", on);
    // (a page with nothing to focus in it can be focused itself, so Tab still reaches it)
    if (!p.page.querySelector(FOCUSABLE)) p.page.tabIndex = 0;
  });
  const { page, tab } = item.pages[at], stage = page.querySelector(".dexstage canvas")?.parentNode;
  if (stage) showPond(stage); else stopPond();
  page.dispatchEvent(new CustomEvent("dex:page", { bubbles: true, detail: { chosen } }));
  if (focus) tab.focus();
  if (hash) history.replaceState(null, "", address(item));
}

// Choosing an entry. "chosen" means someone picked it (a click, Enter, or a link to it),
// not just the first one shown or one passed with the arrow keys
function select(item, { chosen = false, focus = false, scroll = false, hash = true, quiet = false, page = "" } = {}) {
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
  turn(item, Math.max(0, item.pages.findIndex((p) => p.key === page)), { chosen: chosen && !!page, hash });
  if (focus) item.tab.focus();
  // (on a phone the entry is below the list, so choosing one goes to it; at any width,
  // choosing one while scrolled past its top goes back up to its name)
  if ((scroll && narrow.matches) || ((scroll || focus) && item.li.getBoundingClientRect().top < 0)) {
    item.li.scrollIntoView({ block: "start", behavior: reduceMotion.matches ? "auto" : "smooth" });
  }
}

// Another project comes up out of the Pokédex's screen (js/bits.js), over the entry it takes the place of
function show(item, swap) {
  const on = current && current !== item && !narrow.matches && current.li;
  if (!on || !bit("slot", on, { mid: swap, at: { which: items.indexOf(item) } })) swap();
}

// Arriving at #its-id or #its-id/a-page (or following a link to one) chooses it
function fromHash(quiet = false) {
  let id = "", page = "";
  try { [id, page] = decodeURIComponent(location.hash.slice(1)).split("/"); } catch { /* a mangled link names nothing */ }
  const item = id && items.find((i) => i.key === id);
  if (item) select(item, { chosen: true, hash: false, quiet, page });
  return !!item;
}

// Arrow keys, Home and End along a row of tabs
function keys(row, tabs, sideways, go) {
  row.addEventListener("keydown", (e) => {
    const at = tabs.indexOf(document.activeElement), n = tabs.length;
    if (at < 0) return;
    const [next, previous] = sideways() ? ["ArrowRight", "ArrowLeft"] : ["ArrowDown", "ArrowUp"];
    const to = { [next]: (at + 1) % n, [previous]: (at - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  });
}

if (list) {
  try {
    items = build();
    for (const i of items) {
      i.tab.addEventListener("click", (event) => {
        show(i, () => select(i, { chosen: true, scroll: true }));
        if (narrow.matches && event.detail === 0) {
          const heading = i.li.querySelector("h2");
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      });
      i.li.addEventListener("dex:choose", () => select(i, { chosen: true, scroll: true }));
      i.pages.forEach((p, n) => p.tab.addEventListener("click", () => { p.page.classList.toggle("from-left", n < i.at); turn(i, n, { chosen: true }); }));
      keys(i.pages[0].tab.parentNode, i.pages.map((p) => p.tab), () => true, (n) => turn(i, n, { focus: true }));
      // (the big button on an entry's first page goes to the page it names)
      i.li.addEventListener("click", (e) => {
        const b = e.target.closest("[data-open]");
        if (!b) return;
        turn(i, i.pages.findIndex((p) => p.key === b.dataset.open), { chosen: true, focus: true });
        if (narrow.matches) i.li.scrollIntoView({ block: "start", behavior: reduceMotion.matches ? "auto" : "smooth" });
      });
    }
    keys(items[0].tab.closest("[role=tablist]"), items.map((i) => i.tab), () => across.matches, (n) => select(items[n], { focus: true }));
    // The first entry is shown at once, and announced once the other scripts (the babies and the
    // demos) are listening, so a link straight to a project still hatches its egg
    const linked = fromHash(true);
    if (!linked) select(items[0], { hash: false, quiet: true });
    // (a reload or a step back isn't a choice, so the address an earlier visit left doesn't hatch anything)
    const nav = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
    const arrived = linked && (!nav || nav.type === "navigate");
    const announce = () => {
      current.li.dispatchEvent(new CustomEvent("dex:select", { detail: { chosen: arrived } }));
      current.pages[current.at].page.dispatchEvent(new CustomEvent("dex:page", { bubbles: true, detail: { chosen: false } }));
    };
    // (module scripts run while the page is "interactive", just before DOMContentLoaded)
    if (document.readyState === "complete") announce();
    else document.addEventListener("DOMContentLoaded", announce, { once: true });
    window.addEventListener("hashchange", () => fromHash());
  } catch (err) {
    console.warn("The Pokédex view couldn't be set up, so the plain list stays.", err);
    if (undoSetup) teardown(undoSetup);
    stopPond();
    items = []; current = null;
  }
}
