// Coming into the cave (js/cave.js): the view goes from one end of the room to the other and meets the six
// one at a time, close up, so you see who's there and how far the room goes. A click, a key or a scroll ends it
const { min, max, abs, sin, PI } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => v * v * (3 - 2 * v), lerp = (a, b, k) => a + (b - a) * k;
const STAY = 1150, AIM = 0.43;

export function meet(c) {
  const { box, stage, back, list } = c, who = [...list].sort((a, b) => a.home[0] - b.home[0]), over = document.createElement("div");
  over.className = "cave__meet";
  over.innerHTML = `<div class="cave__hello" hidden><p aria-hidden="true"></p><small aria-hidden="true"></small><i aria-hidden="true">${who.map(() => "<b></b>").join("")}</i><button type="button">Skip</button></div>`;
  back.parentElement.insertBefore(over, box.querySelector(".cave__top"));
  const hello = over.firstChild, [line, mix, pips] = hello.children;
  let i = -1, n = 0, going = 0, met = false, off = false, view = { x: c.cam + c.V / 2, y: c.H * AIM, z: 1 }, from = view, to = view;

  const close = (m) => ({ x: m.x, y: m.y - m.H * 0.55, z: cl(min((0.36 * c.H) / m.H, (0.62 * c.V) / m.wide), 1.15, 1.75) });
  const next = (t, ms) => { from = view; to = t; n = 0; met = false; going = ms || 400 + 500 * cl(abs(t.x - view.x) / c.V, 0, 1.2); };
  function place() {
    const { V, W, H } = c, { x, y, z } = view, cam = cl(x - V / 2, 0, W - V); c.to(cam);
    const t = z < 1.001 ? "" : `translate(${cl(V / 2 - (x - cam) * z, V - V * z, 0)}px, ${cl(H * AIM - y * z, H - H * z, 0)}px) scale(${z})`;
    for (const el of [stage, back]) { el.style.transformOrigin = t && "0 0"; el.style.transform = t; }
  }
  function greet(m) {
    met = true; m.met = true; c.say(`A wild ${m.name} appeared!${c.shiny(m) ? " It's shiny!" : ""}`);
    line.textContent = `A wild ${m.name} appeared!`; mix.textContent = `${c.shiny(m) ? "It's shiny! " : ""}WOOPER + ${m.with}`; hello.style.setProperty("--ink", m.ink); pips.children[i].className = "on";
    hello.hidden = false; hello.classList.remove("is-new"); void hello.offsetWidth; hello.classList.add("is-new");
  }
  // (cut short, everybody's simply there, and the view stays where it had got to)
  function stop() {
    if (off) return; off = true; c.cut(); over.remove(); box.classList.remove("is-meeting");
    next({ x: cl(view.x, c.V / 2, c.W - c.V / 2), y: c.H * AIM, z: 1 }, 380);
  }
  over.addEventListener("click", stop); over.addEventListener("wheel", (e) => { e.preventDefault(); stop(); }, { passive: false });
  const key = (e) => { if (!off && !["Tab", "Shift", "Control", "Alt", "Meta", "Escape", "Enter", " "].includes(e.key)) stop(); }; box.addEventListener("keydown", key, true);
  box.classList.add("is-meeting");

  return {
    stop,
    // The next bit of it. Says whether there's any more
    step(ms) {
      if (i < 0) next(close(who[(i = 0)]));
      n += ms; const k = cl(n / going), e = ease(k), far = cl(abs(to.x - from.x) / c.V);
      view = { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), z: max(1, lerp(from.z, to.z, e) - 0.3 * far * sin(k * PI)) * (1 + 0.03 * cl((n - going) / STAY) * (to.z > 1)) };
      place();
      if (!off && i < who.length && !met && k > 0.82) greet(who[i]);
      if (k < 1) return true;
      if (off || i >= who.length) { box.removeEventListener("keydown", key, true); view.z = 1; place(); if (!off) { off = true; over.remove(); box.classList.remove("is-meeting"); } c.done(); return false; }
      if (n > going + STAY) { if (++i < who.length) next(close(who[i])); else { hello.classList.add("is-gone"); next({ x: c.W / 2, y: c.H * AIM, z: 1 }); } }
      return true;
    },
  };
}
