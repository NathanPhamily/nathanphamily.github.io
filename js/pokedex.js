// Projects, one to a screen: their fronts slide past side by side (arrows, a swipe or the arrow keys),
// with a row underneath to pick from, and more on the one that's showing further down, in tabs. It's
// built from the page's own list, which is left as it is if anything here goes wrong (and with no
// JavaScript at all). Other scripts hear "dex:select" and "dex:deselect" on an entry, and "dex:page"
// on a page
import { showPond, stopPond } from "./dex-sprite.js?v=1260";
import { sfx } from "./sound.js";

const list = document.querySelector("ul.projects");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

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
// ("How it works" is #its-id/how, unless its page names a data-key)
const slug = (name) => name.toLowerCase().replace(/^the /, "").split(" ")[0];

// (a long name can turn onto a second line where a capital starts a new word)
function label(name) {
  const s = el("span", "dexlist__name"), cut = name.search(/[a-z][A-Z]{2}/) + 1;
  if (cut) s.append(name.slice(0, cut), document.createElement("wbr"), name.slice(cut)); else s.textContent = name;
  return s;
}

// Reading each entry and making its tabs, without touching the page yet
function read() {
  const rows = [...list.querySelectorAll(":scope > li.project")];
  if (!rows.length) throw new Error("no projects");
  return rows.map((li) => {
    const h2 = li.querySelector("h2"), pages = [...li.querySelectorAll(":scope > .entry__page")], front = li.querySelector(":scope > .front");
    if (!li.id || !h2 || !front || !pages.length) throw new Error("an entry is missing its id, name or pages");
    const name = h2.firstChild.textContent.trim(), tab = tabOf("dexlist__tab", "tab-" + li.id, li.id);
    const line = (li.dataset.line || h2.querySelector(".project__org")?.textContent || "").trim();
    tab.append(el("span", "dexlist__no", li.querySelector(".project__no").textContent.trim()), label(name),
      el("span", "dexlist__line", line));
    const row = el("div", "dexlist__row");
    row.setAttribute("role", "presentation");
    row.append(tab);
    return { li, front, key: li.id, name, tab, row, kind: li.dataset.kind || "", at: 0, pages: pages.map((page) => {
      const key = page.dataset.key || slug(page.dataset.page), id = `${li.id}-${key}`;
      return { page, key, id, tab: tabOf("entry__tab", "tab-" + id, id, page.dataset.page) };
    }) };
  });
}

const arrowhead = () => { const a = el("i", "entry__arrow", "→"); a.setAttribute("aria-hidden", "true"); return a; };
const link = (cls, item) => { const a = el("a", cls); a.href = "#" + item.key; a.setAttribute("aria-label", "Next: " + item.name); return a; };
// The card at the end of a project, in the next one's own colors and picture
function nextUp(item) {
  const a = link("upnext", item), pic = el("span", "upnext__pic"), img = el("img"), words = el("span", "upnext__words"), from = item.front.querySelector("img");
  a.dataset.to = item.key;
  img.src = from.getAttribute("src"); img.alt = ""; img.loading = "lazy"; img.decoding = "async"; img.width = from.width; img.height = from.height;
  pic.append(img);
  const line = item.front.querySelector(".project__summary").textContent.trim().match(/^.+?[.?!](?=\s|$)/)[0];
  words.append(el("small", "", "Next up"), el("b", "", item.name), el("span", "", line));
  a.append(pic, words, arrowhead());
  return a;
}

function build() {
  const items = read(), undo = [];
  const tablist = el("div", "dexlist");
  tablist.setAttribute("role", "tablist");
  tablist.setAttribute("aria-label", "Projects");
  tablist.append(...items.map((i) => i.row));
  const screen = el("div", "show"), stage = el("div", "show__stage"), bar = el("div", "show__bar");
  fronts = el("div", "fronts");
  const arrow = (by, word) => {
    const b = button("fronts__go");
    b.dataset.by = by < 0 ? "back" : "on";
    b.setAttribute("aria-label", word + " project");
    b.innerHTML = `<svg viewBox="0 0 9 9" aria-hidden="true"><path d="M0 0h3v1h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v1h-3v-1h1v-1h1v-1h1v-1h1v-1h-1v-1h-1v-1h-1v-1h-1z"/></svg>`;
    b.addEventListener("click", () => step(by));
    return b;
  };
  bar.append(arrow(-1, "Previous"), tablist, arrow(1, "Next"));
  stage.append(fronts, bar);

  // Putting it on the page, undoing every step if any of them fails
  try {
    const before = list.previousSibling, parent = list.parentNode;
    parent.insertBefore(screen, list);
    screen.append(stage, list);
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
      // (and its front goes in with the others)
      const under = i.front.nextSibling;
      i.front.id = "front-" + li.id;
      i.front.setAttribute("role", "group"); i.front.setAttribute("aria-label", i.name);
      fronts.append(i.front);
      undo.push(() => { li.insertBefore(i.front, under); i.front.inert = false; for (const a of ["id", "role", "aria-label"]) i.front.removeAttribute(a); });
      const bar = el("div", "entry__bar"), tabs = el("div", "entry__tabs"), stack = el("div", "entry__pages"), after = items[(n + 1) % items.length];
      tabs.setAttribute("role", "tablist");
      tabs.setAttribute("aria-label", i.name + " pages");
      tabs.append(...i.pages.map((p) => p.tab));
      for (const p of i.pages) {
        p.page.id = p.id;
        p.page.setAttribute("role", "tabpanel");
        p.page.setAttribute("aria-labelledby", p.tab.id);
        undo.push(() => { p.page.removeAttribute("id"); p.page.removeAttribute("role"); p.page.removeAttribute("aria-labelledby"); p.page.removeAttribute("tabindex"); p.page.classList.remove("is-on"); });
      }
      // (they stay at the top of the screen with its name while you read, and the way to the next one's at both ends)
      const name = el("b", "entry__name", i.name), next = link("entry__next", after), up = nextUp(after);
      next.append(el("span", "", "Next: " + after.name), arrowhead());
      const back = el("a", "back-projects", "Back to projects");
      back.href = "projects.html";
      back.dataset.backProjects = "";
      back.hidden = true;
      bar.append(back, name, tabs, next);
      li.append(bar, stack, up);
      stack.append(...i.pages.map((p) => p.page));
      undo.push(() => { li.append(...i.pages.map((p) => p.page)); bar.remove(); stack.remove(); up.remove(); });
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

let items = [], current = null, undoSetup = null, fronts = null, filter = "all";
const shown = () => items.filter((i) => filter === "all" || i.kind === filter);
const shownAt = (item) => Math.max(0, shown().indexOf(item));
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
  syncBack();
}

// Choosing an entry. "chosen" means someone picked it (a click, Enter, or a link to it),
// not just the first one shown or one passed with the arrow keys
function select(item, { chosen = false, focus = false, slide = true, hash = true, quiet = false, page = "" } = {}) {
  const prev = current;
  current = item;
  for (const i of items) {
    const on = i === item;
    i.tab.setAttribute("aria-selected", String(on));
    i.tab.tabIndex = on ? 0 : -1;
    i.li.hidden = !on;
    i.li.classList.toggle("is-open", on);
    i.front.inert = !on;
    if (on) i.front.classList.remove("is-waiting");
  }
  if (!quiet) {
    if (prev && prev !== item) prev.li.dispatchEvent(new CustomEvent("dex:deselect"));
    item.li.dispatchEvent(new CustomEvent("dex:select", { detail: { chosen } }));
  }
  turn(item, Math.max(0, item.pages.findIndex((p) => p.key === page)), { chosen: chosen && !!page, hash });
  if (focus) item.tab.focus({ preventScroll: true });
  if (slide) fronts.scrollTo({ left: shownAt(item) * fronts.clientWidth, behavior: quiet || !prev || reduceMotion.matches ? "auto" : "smooth" });
  syncBack();
}

// The one before or after, round to the other end
function step(by) {
  const vis = shown(), n = vis.length;
  if (!n) return;
  sfx("swoop", 0, by * 0.5);
  select(vis[(vis.indexOf(current) + by + n) % n], { chosen: true });
}

function projectOpen() {
  let id = "";
  try { id = decodeURIComponent(location.hash.slice(1)).split("/")[0]; } catch { /* a mangled link names nothing */ }
  return !!(id && items.find((i) => i.key === id));
}

function syncBack() {
  const on = projectOpen();
  for (const a of document.querySelectorAll("[data-back-projects]")) a.hidden = !on;
}

function applyFilter(kind) {
  filter = kind || "all";
  const vis = shown();
  for (const i of items) {
    const on = vis.includes(i);
    i.row.hidden = !on;
    i.front.hidden = !on;
    i.front.style.display = on ? "" : "none";
  }
  const chips = document.querySelector("[data-filters]");
  if (chips) {
    for (const b of chips.querySelectorAll("[data-filter]")) b.setAttribute("aria-pressed", String(b.dataset.filter === filter));
    chips.dataset.showing = String(vis.length);
  }
  if (current && !vis.includes(current) && vis[0]) select(vis[0], { chosen: true, slide: false, hash: !!location.hash });
  else if (current) fronts.scrollTo({ left: shownAt(current) * fronts.clientWidth, behavior: "instant" });
}

// Another page of it, from further down: back to where its pages start
const atTop = (item) => { if (item.li.getBoundingClientRect().top < 0) down(item, "instant"); };
// Down to more on this one, at a page of it
const down = (item, behavior) => window.scrollTo({ top: item.li.getBoundingClientRect().top + scrollY, behavior });
const calmly = () => (reduceMotion.matches ? "auto" : "smooth");
function open(item, key, focus) {
  turn(item, Math.max(0, item.pages.findIndex((p) => p.key === key)), { chosen: true });
  history.replaceState(null, "", `#${item.key}/${key}`);
  syncBack();
  if (focus) item.pages[item.at].tab.focus({ preventScroll: true });
  down(item, calmly());
}

// Arriving at #its-id or #its-id/a-page (or following a link to one) chooses it
function fromHash(quiet = false) {
  let id = "", page = "";
  try { [id, page] = decodeURIComponent(location.hash.slice(1)).split("/"); } catch { /* a mangled link names nothing */ }
  const item = id && items.find((i) => i.key === id);
  if (item && filter !== "all" && item.kind !== filter) applyFilter("all");
  if (item) select(item, { chosen: true, hash: false, quiet, page });
  else syncBack();
  if (item && !page && !quiet) scrollTo({ top: 0, behavior: window.scenes?.on() ? "instant" : calmly() }); // (at once, where a scene's covering it)
  if (item && page) {
    if (document.readyState !== "complete") addEventListener("load", () => down(item, "instant"), { once: true });
    down(item, "instant");
  }
  return !!item;
}

// Arrow keys, Home and End along a row of tabs
function keys(row, tabs, sideways, go) {
  row.addEventListener("keydown", (e) => {
    const live = tabs.filter((t) => !t.closest("[hidden]"));
    const at = live.indexOf(document.activeElement), n = live.length;
    if (at < 0) return;
    const [next, previous] = sideways() ? ["ArrowRight", "ArrowLeft"] : ["ArrowDown", "ArrowUp"];
    const to = { [next]: (at + 1) % n, [previous]: (at - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(tabs.indexOf(live[to]));
  });
}

if (list) {
  try {
    items = build();
    for (const i of items) {
      i.tab.addEventListener("click", () => select(i, { chosen: true }));
      // (somebody arriving from the dive is there at once)
      i.li.addEventListener("dex:choose", () => { if (filter !== "all" && i.kind !== filter) applyFilter("all"); select(i, { chosen: true, slide: false }); fronts.scrollTo({ left: shownAt(i) * fronts.clientWidth, behavior: "instant" }); });
      i.pages.forEach((p, n) => p.tab.addEventListener("click", () => { p.page.classList.toggle("from-left", n < i.at); turn(i, n, { chosen: true }); atTop(i); }));
      keys(i.pages[0].tab.parentNode, i.pages.map((p) => p.tab), () => true, (n) => { turn(i, n, { focus: true }); atTop(i); });
      // (the buttons on its front go down to the page they name)
      i.front.addEventListener("click", (e) => { const b = e.target.closest("[data-open]"); if (b) open(i, b.dataset.open, e.detail === 0); });
    }
    // (the bar gets its line along the bottom once it's holding at the top)
    const held = new IntersectionObserver((seen) => { for (const e of seen) e.target.classList.toggle("is-held", e.intersectionRatio < 1 && e.boundingClientRect.top < 1); }, { rootMargin: "-1px 0px 0px", threshold: [0, 1] });
    for (const i of items) held.observe(i.li.querySelector(".entry__bar"));
    keys(items[0].tab.closest("[role=tablist]"), items.map((i) => i.tab), () => true, (n) => select(items[n], { focus: true }));
    const chips = document.querySelector("[data-filters]");
    chips?.addEventListener("click", (e) => { const b = e.target.closest("[data-filter]"); if (b) applyFilter(b.dataset.filter); });
    document.addEventListener("click", (e) => {
      const a = e.target.closest("[data-back-projects]");
      if (!a) return;
      e.preventDefault();
      history.replaceState(null, "", location.pathname + location.search);
      syncBack();
      scrollTo({ top: 0, behavior: calmly() });
    });
    // The big pictures nobody can see yet wait until the way in has finished, then come one at a time
    // (all at once, they made it stutter). Anybody sliding there sooner gets them straight away
    const waiting = () => items.filter((i) => i.front.classList.contains("is-waiting"));
    const all = () => { list.classList.remove("is-waiting"); waiting().forEach((i) => i.front.classList.remove("is-waiting")); };
    const next = () => { list.classList.remove("is-waiting"); const i = waiting()[0]; if (i) { i.front.classList.remove("is-waiting"); setTimeout(next, 350); } };
    const begin = () => setTimeout(next, 1600);
    for (const i of items) i.front.classList.add("is-waiting");
    if (!/\//.test(location.hash)) list.classList.add("is-waiting"); // (and so do the ones further down, unless that's where the link goes)
    if (document.prerendering) document.addEventListener("prerenderingchange", begin, { once: true }); else begin();
    for (const t of ["pointerdown", "touchstart", "wheel", "keydown", "scroll"]) addEventListener(t, all, { once: true, passive: true });
    // A swipe picks whichever one it settles on; the arrow keys work from anywhere on the front
    let rest = 0;
    fronts.addEventListener("scroll", () => {
      clearTimeout(rest);
      rest = setTimeout(() => { const vis = shown(), at = vis[Math.round(fronts.scrollLeft / fronts.clientWidth)]; if (at && at !== current) select(at, { chosen: true, slide: false }); }, 140);
    }, { passive: true });
    new ResizeObserver(() => { if (current) fronts.scrollTo({ left: shownAt(current) * fronts.clientWidth, behavior: "instant" }); }).observe(fronts);
    addEventListener("keydown", (e) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!by || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || document.querySelector("[data-deep]:not([hidden])") || document.querySelector("dialog[open], :popover-open")) return;
      if (e.target !== document.body && !e.target.closest(".front, .fronts__go")) return;
      e.preventDefault(); step(by);
    });
    // The first entry is shown at once, and announced once the other scripts (the babies and the
    // demos) are listening, so a link straight to a project still hatches its egg
    const linked = fromHash(true);
    if (!linked) { select(items[0], { hash: false, quiet: true }); syncBack(); }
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
    const chips = document.querySelector("[data-filters]");
    chips?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-filter]");
      if (!b) return;
      const kind = b.dataset.filter;
      for (const chip of chips.querySelectorAll("[data-filter]")) chip.setAttribute("aria-pressed", String(chip === b));
      for (const li of list.querySelectorAll(":scope > li.project")) li.hidden = kind !== "all" && li.dataset.kind !== kind;
    });
  }
}
