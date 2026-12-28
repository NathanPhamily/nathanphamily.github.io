// This Pond's clips of the site itself: the reel on its first page, and the tour, where the list of
// places becomes a screen with a picture of each to pick from. A clip is only fetched when it's
// wanted, and with reduced motion it stays a picture until it's played
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

// A clip with its own pause button
function player(name, label) {
  const box = el("div", "clip"), video = el("video"), b = el("button", "clip__pause");
  let held = calm.matches, on = false;
  Object.assign(video, { muted: true, loop: true, playsInline: true, preload: "none" });
  video.setAttribute("aria-label", label);
  b.type = "button";
  const go = () => {
    const play = on && !held && !document.hidden;
    b.textContent = held ? "Play" : "Pause";
    b.setAttribute("aria-label", (held ? "Play" : "Pause") + " the clip");
    if (!play) { video.pause(); return; }
    if (!video.src) video.src = `assets/pond/${name}.webm`;
    video.play().catch(() => { if (on && !document.hidden && video.error) box.classList.add("is-still"); });
  };
  const show = (to, words) => { name = to; video.removeAttribute("src"); video.load(); video.poster = `assets/pond/${name}.webp`; video.setAttribute("aria-label", words); go(); };
  video.poster = `assets/pond/${name}.webp`;
  b.addEventListener("click", () => { held = !held; go(); });
  document.addEventListener("visibilitychange", go);
  box.append(video, b);
  return { box, show, run: (is) => { on = is; go(); } };
}

const reel = document.querySelector("[data-reel]"), tour = document.querySelector("[data-tour]");
const clips = [];
if (reel) {
  const p = player("reel", reel.querySelector("img").alt);
  reel.replaceChildren(p.box);
  clips.push([reel, p]);
}
if (tour) {
  const places = [...tour.querySelectorAll("a")].map((a) => ({ a, name: a.querySelector("b").textContent, line: a.querySelector("span").textContent, img: a.querySelector("img") }));
  const clipOf = (p) => p.img.getAttribute("src").match(/(\w+)\.webp/)[1];
  const p = player(clipOf(places[0]), places[0].name), words = el("div", "tour__words"), title = el("h3"), line = el("p"), link = el("a");
  const stage = el("div", "tour__stage"), picks = el("div", "tour__picks");
  words.setAttribute("aria-live", "polite");
  words.append(title, line);
  picks.setAttribute("role", "group"); picks.setAttribute("aria-label", "Places on the site");
  const pick = (n, chosen) => {
    const at = places[n];
    [...picks.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === n)));
    title.textContent = at.name; line.textContent = at.line;
    link.href = at.a.href; link.textContent = at.a.dataset.go + " →";
    link.toggleAttribute("data-tide", at.a.hasAttribute("data-tide"));
    if (chosen) p.show(clipOf(at), at.name);
  };
  picks.append(...places.map(({ name, img }, n) => {
    const b = el("button");
    b.type = "button";
    b.append(img, el("span", "", name));
    b.addEventListener("click", () => pick(n, true));
    return b;
  }));
  const below = el("div", "tour__below");
  below.append(words, link);
  stage.append(p.box, below);
  tour.replaceChildren(stage, picks);
  tour.classList.add("is-live");
  pick(0);
  clips.push([tour, p]);
}
document.addEventListener("dex:page", (e) => { for (const [box, p] of clips) p.run(e.target.contains(box)); });
