// Captioned project photos open large. Arrows move through the photos of the same project.
// Escape or the close control returns to the project. Captions stay as written; none are Untitled.
const shots = () => {
  const groups = new Map();
  const add = (project, img, caption, src) => {
    const text = (caption || "").trim();
    if (!project || !text || /^untitled$/i.test(text)) return;
    if (!groups.has(project)) groups.set(project, []);
    groups.get(project).push({ img, caption: text, src: src || img.currentSrc || img.src, alt: img.alt || text });
  };
  for (const fig of document.querySelectorAll(".project figure, .is-dex figure")) {
    const project = fig.closest(".project") || document.getElementById(fig.closest("[data-for]")?.dataset.for || "");
    const caption = fig.querySelector("figcaption")?.textContent;
    const img = fig.querySelector("img");
    if (img) add(project, img, caption, img.src);
    else if (fig.closest(".pcb-strip")) {
      const layer = /bottom/i.test(caption || "") || /Bottom copper/.test(fig.textContent) ? "bottom" : "top";
      const pic = fig.querySelector("div") || fig;
      add(project || document.querySelector("#thermistordaq"), pic, caption, `assets/thermistordaq-${layer}.webp`);
    }
  }
  const board = document.querySelector("[data-board] .board__view img");
  if (board) add(document.querySelector("#thermistordaq"), board, board.dataset.caption || board.alt, board.src);
  return groups;
};

const projectOf = (node) => node.closest(".project") || document.querySelector("#thermistordaq");

let box, pic, words, prev, next, close, group = [], at = 0, opener = null;

function ensure() {
  if (box) return;
  box = document.createElement("dialog");
  box.className = "lightbox";
  box.setAttribute("aria-label", "Project photo");
  pic = document.createElement("img");
  words = document.createElement("p");
  words.className = "lightbox__cap";
  prev = document.createElement("button");
  next = document.createElement("button");
  close = document.createElement("button");
  prev.type = next.type = close.type = "button";
  prev.className = "lightbox__go";
  next.className = "lightbox__go";
  close.className = "lightbox__x";
  prev.dataset.by = "back";
  prev.setAttribute("aria-label", "Previous photo");
  next.setAttribute("aria-label", "Next photo");
  close.setAttribute("aria-label", "Close the photo");
  prev.textContent = "‹";
  next.textContent = "›";
  close.textContent = "×";
  box.append(pic, words, prev, next, close);
  document.body.append(box);
  prev.addEventListener("click", () => show(at - 1));
  next.addEventListener("click", () => show(at + 1));
  close.addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  box.addEventListener("close", () => opener?.focus?.({ focusVisible: false }));
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); show(at - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); show(at + 1); }
  });
}

function show(n) {
  if (!group.length) return;
  at = (n + group.length) % group.length;
  const item = group[at];
  pic.src = item.src;
  pic.alt = item.alt;
  words.textContent = item.caption;
  prev.hidden = next.hidden = group.length < 2;
}

function openFrom(node) {
  const project = projectOf(node);
  const all = shots();
  group = all.get(project) || [];
  const hit = group.findIndex((item) => item.img === node || item.img.contains?.(node) || node.contains?.(item.img));
  if (hit < 0) return false;
  ensure();
  opener = node.closest("button, a, img, figure, div") || node;
  show(hit);
  box.showModal();
  close.focus({ focusVisible: false });
  return true;
}

document.addEventListener("click", (e) => {
  if (e.target.closest(".lightbox, button.board__mark, .board__layers, .board__spots, .board__explode, .board__parts, .board.is-exploded .board__view, .board.has-part .board__view")) return;
  const fig = e.target.closest("figure.shot, figure.made__figure, .pcb-strip figure, .board__view");
  if (!fig) return;
  const node = e.target.closest("img") || fig.querySelector("img") || fig.querySelector("div") || fig;
  if (openFrom(node) || openFrom(fig)) e.preventDefault();
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const fig = e.target.closest?.("figure.shot, figure.made__figure, .pcb-strip figure");
  if (!fig || e.target.closest("a, button")) return;
  const node = fig.querySelector("img, div") || fig;
  if (openFrom(node) || openFrom(fig)) e.preventDefault();
});

function markZoom() {
  for (const fig of document.querySelectorAll("figure.shot, figure.made__figure, .pcb-strip figure")) {
    fig.classList.add("is-zoom");
    const img = fig.querySelector("img, div");
    if (img && !img.hasAttribute("tabindex")) {
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.setAttribute("aria-label", (fig.querySelector("figcaption")?.textContent || img.alt || "Open photo").trim());
    }
  }
}
markZoom();
document.addEventListener("dex:page", markZoom);
addEventListener("load", markZoom);
