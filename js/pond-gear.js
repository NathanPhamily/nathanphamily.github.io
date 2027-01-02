import { closePondHelp, registerPondControl } from "./pond-help.js?v=2";

const gear = document.querySelector("#pond-gear");
const opener = document.querySelector("[data-gear-open]");
const launcher = gear.querySelector(".pond-gear__device");
const status = gear.querySelector("[data-gear-status]");
const card = document.querySelector("[data-card]");
const cardHome = document.createComment("Trainer Card");
card.before(cardHome);
const compact = matchMedia("(max-width: 720px), (pointer: coarse)");
const apps = new Map();
const stack = [];
let drag = null, from = null;

const links = {
  projects: [".nav__pages a[href='projects.html']", "Open Projects"],
  resume: [".nav__pages a[href$='.pdf']", "Open Résumé PDF"],
  contact: [".nav__pages a[href='contact.html']", "Open Contact"],
};

for (const button of gear.querySelectorAll("[data-gear-app]")) {
  const key = button.dataset.gearApp;
  const title = button.lastChild.textContent.trim();
  const win = document.createElement("dialog");
  win.className = "gear-window card";
  win.id = button.getAttribute("aria-controls");
  win.dataset.gearWindow = key;
  win.setAttribute("aria-labelledby", win.id + "-title");
  win.innerHTML = '<header class="card__head gear-window__bar"><h3><span class="gear-window__grip" aria-hidden="true">::</span> <span data-window-title></span></h3><button class="key" type="button">Close</button></header><div class="gear-window__body"></div>';
  const body = win.querySelector(".gear-window__body");
  const heading = win.querySelector("h3");
  heading.id = win.id + "-title";
  heading.querySelector("[data-window-title]").textContent = title;
  const bar = win.querySelector("header"), close = win.querySelector("button");
  close.setAttribute("aria-label", "Close " + title);
  bar.tabIndex = compact.matches ? -1 : 0;
  bar.setAttribute("aria-label", title + " window title. Use arrow keys to move the window.");
  let source;
  if (key !== "trainer") {
    const [selector, label] = links[key];
    source = document.querySelector(selector);
    const link = document.createElement("a");
    link.href = source.href;
    link.className = "key key--gold";
    link.textContent = label + " ↗";
    if (key === "resume") { link.target = "_blank"; link.rel = "noopener"; }
    body.append(link);
    if (key === "resume") {
      const download = document.querySelector("#links a[download]");
      if (download) {
        const save = document.createElement("a");
        save.href = download.href;
        save.download = download.download;
        save.textContent = download.textContent;
        save.className = "key";
        body.append(save);
      }
    }
  }
  gear.append(win);
  const app = { key, title, button, win, body, bar, close, source };
  apps.set(key, app);
  button.addEventListener("click", () => openWindow(app));
  close.addEventListener("click", () => closeWindow(app));
  win.addEventListener("focusin", () => raise(app));
  win.addEventListener("pointerdown", () => raise(app));
  bar.addEventListener("pointerdown", event => startDrag(event, app));
  bar.addEventListener("pointermove", event => {
    if (drag?.id === event.pointerId) place(app, event.clientX - drag.x, event.clientY - drag.y);
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) bar.addEventListener(name, event => {
    if (drag?.id === event.pointerId) drag = null;
  });
  bar.addEventListener("keydown", event => {
    if (compact.matches || event.target !== bar) return;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!move) return;
    event.preventDefault();
    const { left, top } = win.getBoundingClientRect();
    place(app, left + move[0] * 18, top + move[1] * 18);
  });
}

function raise(app) {
  const i = stack.indexOf(app);
  if (i < 0 || i === stack.length - 1) return;
  stack.splice(i, 1);
  stack.push(app);
  layerWindows();
}

function layerWindows() {
  stack.forEach(({ win }, i) => {
    win.style.zIndex = i + 2;
    win.toggleAttribute("data-front", i === stack.length - 1);
  });
  status.textContent = stack.at(-1)?.title || "Choose an app";
}

function place({ win }, x, y) {
  const { clientWidth: width, clientHeight: height } = gear;
  const rect = win.getBoundingClientRect();
  win.style.left = `${Math.min(Math.max(x, 8), Math.max(8, width - rect.width - 8))}px`;
  win.style.top = `${Math.min(Math.max(y, 8), Math.max(8, height - rect.height - 8))}px`;
}

function startDrag(event, app) {
  if (compact.matches || event.button !== 0 || event.target.closest("button")) return;
  const { left, top } = app.win.getBoundingClientRect();
  drag = { id: event.pointerId, x: event.clientX - left, y: event.clientY - top };
  app.bar.setPointerCapture(event.pointerId);
}

function openWindow(app) {
  if (app.win.open) { raise(app); app.close.focus(); return; }
  if (compact.matches) for (const other of [...stack]) closeWindow(other, false);
  stack.push(app);
  app.win.show();
  app.button.setAttribute("aria-expanded", "true");
  if (app.key === "trainer") {
    app.body.append(card);
    card.dispatchEvent(new Event("pond:gear-card"));
  }
  if (!compact.matches) {
    const deck = launcher.getBoundingClientRect();
    const shift = (stack.length - 1) * 34;
    place(app, deck.right + 20 + shift, deck.top + 28 + shift);
  }
  layerWindows();
  if (app.key === "projects" || app.key === "contact") enrich(app);
  app.close.focus({ preventScroll: true });
}

// The two page launchers surface links from the source pages. The canonical link is
// already present if the request fails, so no app depends on the extra preview.
function enrich(app) {
  app.preview ??= fetch(app.source.href).then(async response => {
    if (!response.ok) throw new Error("Page unavailable");
    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    const projects = app.key === "projects";
    const rows = projects ? [...page.querySelectorAll(".project[id]")].map(project => ({
      label: project.querySelector("h2")?.firstChild?.textContent.trim(),
      caption: project.dataset.line,
      href: "#" + project.id,
    })) : [...page.querySelectorAll('[data-email], .post__who a[href*="linkedin.com"], .post__who a[href*="github.com"]')].map(link => ({
      label: link.textContent.trim(),
      href: link.getAttribute("href"),
    }));
    if (!rows.length) return;
    const list = document.createElement("ul");
    list.className = "gear-window__links";
    for (const row of rows) {
      const item = list.appendChild(document.createElement("li"));
      const link = item.appendChild(document.createElement("a"));
      link.href = new URL(row.href, app.source.href).href;
      link.textContent = row.label;
      if (row.caption) {
        const caption = link.appendChild(document.createElement("small"));
        caption.textContent = row.caption;
      }
    }
    app.body.prepend(list);
  }).catch(() => { app.preview = null; });
}

function closeWindow(app, focus = true) {
  if (!app.win.open) return;
  if (app.key === "trainer") {
    if (card.open) card.close();
    cardHome.after(card);
  }
  app.win.close();
  app.button.setAttribute("aria-expanded", "false");
  stack.splice(stack.indexOf(app), 1);
  layerWindows();
  if (focus) (stack.at(-1)?.close || app.button).focus({ preventScroll: true });
}

card.addEventListener("close", () => {
  const app = apps.get("trainer");
  if (app.win.open && app.body.contains(card) && !card.open) closeWindow(app);
});

function openGear() {
  if (gear.open) return;
  closePondHelp();
  from = document.activeElement;
  gear.showModal();
  apps.get("trainer").button.focus();
}

function closeGear() {
  for (const app of [...stack]) closeWindow(app, false);
  drag = null;
  gear.close();
  const target = from instanceof HTMLElement && from.getClientRects().length ? from : document.querySelector("[data-term-open]");
  target?.focus({ preventScroll: true });
}

function escape(event) {
  event.preventDefault();
  event.stopPropagation();
  if (stack.length) closeWindow(stack.at(-1));
  else closeGear();
}

launcher.addEventListener("keydown", event => {
  const tiles = [...apps.values()].map(app => app.button), i = tiles.indexOf(event.target);
  const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 };
  if (i < 0 || !Object.hasOwn(moves, event.key)) return;
  event.preventDefault();
  const next = i + moves[event.key];
  if (next >= 0 && next < tiles.length) tiles[next].focus();
});

gear.addEventListener("cancel", escape);
gear.addEventListener("keydown", event => { if (event.key === "Escape") escape(event); });
gear.querySelector("[data-gear-close]").addEventListener("click", closeGear);
opener.addEventListener("click", openGear);
document.addEventListener("pond:gear", openGear);
registerPondControl(opener);

function fit() {
  for (const { bar } of apps.values()) bar.tabIndex = compact.matches ? -1 : 0;
  if (compact.matches) {
    for (const app of stack.slice(0, -1)) closeWindow(app, false);
  } else for (const app of stack) {
    const { left, top } = app.win.getBoundingClientRect();
    place(app, left, top);
  }
}
compact.addEventListener("change", fit);
addEventListener("resize", fit);
