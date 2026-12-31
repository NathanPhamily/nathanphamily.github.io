// Coming into the cave (js/cave.js). It's dark. The machine wakes up and a light shoots out of it; the view
// follows that from home to home, and each of the six bursts out where it lands, does its whole move, and has its
// name put together out of the two it's made of. A click goes on to the next one; Skip, a key or a scroll ends it
const { min, max, abs, sin, hypot, ceil, PI } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => v * v * (3 - 2 * v), lerp = (a, b, k) => a + (b - a) * k;
const WAKE = 2700, STAY = 3300, SHED = 280, TYPED = 26, AIM = 0.45, LANDS = 0.78, TAIL = 11;

// The dark, with a hole in it: painted small, once, and only moved after that
function shade(V, H) {
  const cell = V < 641 ? 5 : 7, n = ceil((2.3 * max(V, H)) / cell / 2) * 2, c = document.createElement("canvas"), g = c.getContext("2d"), r = (0.3 * min(V * 1.15, H)) / cell;
  c.width = c.height = n; g.fillStyle = "#050a18"; g.fillRect(0, 0, n, n);
  for (const [k, a] of [[2.1, 0.95], [1.6, 0.84], [1.25, 0.55], [1, 0]]) for (let y = -ceil(r * k); y <= r * k; y++) {
    const w = Math.round(Math.sqrt(max(0, (r * k) ** 2 - y * y))); g.clearRect(n / 2 - w, n / 2 + y, w * 2, 1); g.globalAlpha = a; g.fillRect(n / 2 - w, n / 2 + y, w * 2, 1); g.globalAlpha = 1;
  }
  c.className = "cave__dark"; Object.assign(c.style, { width: n * cell + "px", height: n * cell + "px", left: (-n * cell) / 2 + "px", top: (-n * cell) / 2 + "px" });
  return c;
}
const ORB = ["...ooo...", "..ooooo..", ".oowwwoo.", "oowwwwwoo", "oowwwwwoo", "oowwwwwoo", ".oowwwoo.", "..ooooo..", "...ooo..."];
function orb() {
  const s = 'http://www.w3.org/2000/svg', el = document.createElementNS(s, "svg"); el.setAttribute("viewBox", "0 0 9 9"); el.setAttribute("class", "cave__orb");
  el.innerHTML = ["o", "w"].map((k) => `<path fill="${k === "w" ? "#fff" : "currentColor"}" d="${ORB.map((r, y) => { const a = r.indexOf(k), b = r.lastIndexOf(k); return a < 0 ? "" : `M${a} ${y}h${b - a + 1}v1h${a - b - 1}z`; }).join("")}"/>`).join("");
  return el;
}

export function meet(c) {
  const { box, stage, back, list } = c, who = [...list].sort((a, b) => a.home[0] - b.home[0]), over = document.createElement("div");
  over.className = "cave__meet";
  over.innerHTML = `<div class="cave__bar"></div><div class="cave__title" aria-hidden="true"><small></small><p></p><em><span></span><s></s></em></div><ol aria-hidden="true"></ol><button type="button">Skip</button>`;
  const dark = shade(c.V, c.H), light = orb(), tail = Array.from({ length: TAIL }, (_, k) => { const e = document.createElement("i"); e.className = "cave__spark"; e.style.setProperty("--s", (1 - k / TAIL).toFixed(2)); return e; }), [small, line, typed, rest] = over.querySelectorAll("small, p, em span, s"), words = line.parentElement, faces = over.querySelector("ol");
  over.prepend(dark, ...tail, light); back.parentElement.insertBefore(over, box.querySelector(".cave__top"));
  faces.append(...who.map((m) => { const li = document.createElement("li"); li.append(c.face(m, 34)); return li; }));
  const [gx, gy] = c.gate, mid = { x: c.W / 2, y: c.H * AIM, z: 1 };
  let i = -1, n = 0, going = WAKE, met = false, off = false, shot = false, gone = 0, seat = [0, 0, 1], view = mid, from = mid, to = { x: gx, y: gy, z: 1.55 }, fly = null, spot = [gx, gy], was = [], dusk = 1, mixed = 0, tale = "", told = 0, landed = 0;

  const heart = (m) => [m.x, m.y - m.H * 0.5], close = (m) => ({ x: m.x, y: m.y - m.H * 0.5, z: cl(min((0.4 * c.H) / m.H, (0.66 * c.V) / m.wide), 1.15, 1.9) });
  const next = (t, ms) => { from = view; to = t; n = 0; met = false; going = ms || 1700 + 700 * cl(abs(t.x - view.x) / c.V, 0, 1.3); };
  const fresh = () => { words.classList.remove("is-new", "is-gone"); void line.offsetWidth; words.classList.add("is-new"); };
  const tell = (s, k) => { tale = s; told = k; typed.textContent = s.slice(0, k); rest.textContent = s.slice(k); };
  const say = (a, b) => {
    small.textContent = ""; line.style.cssText = "color:#fff"; line.replaceChildren(...[...a].map((ch, k) => { const s = document.createElement("span"); s.textContent = ch === " " ? "\u00a0" : ch; s.style.animationDelay = k * 34 + "ms"; return s; }));
    tell(b, b.length); fresh();
  };
  const hush = () => words.classList.add("is-gone");
  // The name: GOLETT + WOOPER, what isn't needed drops off, and GOLE and PER come together
  function mix(m) {
    let k = 0; while (m.with[k] === m.name[k]) k++;
    const bit = (tag, t, own) => { const e = document.createElement(tag); e.textContent = t; if (own) e.style.color = m.ink; return e; }, end = m.name.length - k;
    small.textContent = ""; tell("", 0); line.style.cssText = "color:#8fd6f7";
    line.replaceChildren(bit("b", m.name.slice(0, k), 1), bit("i", m.with.slice(k), 1), bit("i", "\u00a0+\u00a0"), bit("i", "WOOPER".slice(0, -end)), bit("b", "WOOPER".slice(-end)));
    const full = parseFloat(getComputedStyle(line).fontSize); line.style.fontSize = full * min(0.78, (words.clientWidth - 40) / [...line.children].reduce((w, e) => w + e.offsetWidth, 0)) + "px"; fresh();
  }
  function join(m) {
    const bits = [...line.querySelectorAll("b")], at = bits.map((e) => e.getBoundingClientRect()); words.classList.remove("is-new", "is-shed");
    for (const e of line.querySelectorAll("i")) e.remove(); line.style.cssText = `color:${m.ink}`; bits[0].style.color = "";
    bits.forEach((e, j) => { const r = e.getBoundingClientRect(), o = at[j]; e.animate([{ transform: `translate(${o.left - r.left}px,${o.top - r.top}px) scale(${o.height / r.height})`, color: "#fff" }, { transform: "none", color: "#fff", offset: 0.7 }, { transform: "none", color: m.ink }], { duration: 520, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }); });
    small.textContent = `${m.with} + WOOPER${c.shiny(m) ? ", and it’s shiny!" : ""}`; tell(m.line, 0); landed = 0;
  }
  const seen = ([x, y]) => [(x - seat[0]) * view.z + seat[1], y * view.z + seat[2]];
  function place() {
    const { V, W, H } = c, { x, y, z } = view, cam = cl(x - V / 2, 0, W - V); c.to(cam);
    seat = z < 1.001 ? [cam, 0, 0] : [cam, cl(V / 2 - (x - cam) * z, V - V * z, 0), cl(H * AIM - y * z, H - H * z, 0)];
    const t = z < 1.001 ? "" : `translate(${seat[1]}px, ${seat[2]}px) scale(${z})`;
    for (const el of [stage, back]) { el.style.transformOrigin = t && "0 0"; el.style.transform = t; }
    const [sx, sy] = seen(spot); dark.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0)`; dark.style.opacity = dusk.toFixed(3);
  }
  // The light, on its way to whoever's next, and the bits it leaves behind
  function shine(k) {
    const on = fly && k < LANDS;
    if (on) { const e = ease(cl(k / LANDS)), [a, b] = fly, far = hypot(b[0] - a[0], b[1] - a[1]); spot = [lerp(a[0], b[0], e), lerp(a[1], b[1], e) - sin(e * PI) * min(far * 0.16, c.H * 0.2)]; was.unshift(spot); }
    else was.pop();
    was.length = min(was.length, TAIL * 2); light.style.visibility = on ? "visible" : "hidden";
    if (on) { const [x, y] = seen(spot); light.style.transform = `translate3d(${x}px,${y}px,0)`; }
    tail.forEach((el, j) => { const p = was[j * 2 + 1]; el.style.visibility = p ? "visible" : "hidden"; if (p) { const [x, y] = seen(p); el.style.transform = `translate3d(${x}px,${y + sin(j * 2.4) * 7}px,0)`; } });
  }
  function send(m) { const a = i ? heart(who[i - 1]) : [gx, gy]; fly = [a, heart(m)]; was = []; over.style.setProperty("--ink", m.ink); hush(); mixed = 0; c.whoosh(m, m.x > a[0] ? 0.6 : -0.6); next(close(m)); }
  function greet(m) {
    met = true; m.met = true; spot = heart(m); c.say(`A wild ${m.name} appeared!${c.shiny(m) ? " It's shiny!" : ""}`);
    join(m); faces.children[i].className = "on";
  }
  function leave() { over.classList.add("is-out"); box.classList.remove("is-meeting"); setTimeout(() => over.remove(), 320); c.wake(0); }
  // (cut short, everybody's simply there, and the view stays where it had got to)
  function stop() {
    if (off) return; off = true; c.cut(); leave(); fly = null; was = [];
    next({ x: cl(view.x, c.V / 2, c.W - c.V / 2), y: c.H * AIM, z: 1 }, 380);
  }
  over.addEventListener("click", (e) => { if (e.target.closest("button")) stop(); else if (met) n = max(n, going + STAY); }); over.addEventListener("wheel", (e) => { e.preventDefault(); stop(); }, { passive: false });
  const key = (e) => { if (!off && !["Tab", "Shift", "Control", "Alt", "Meta", "Escape", "Enter", " "].includes(e.key)) stop(); }; box.addEventListener("keydown", key, true);
  box.classList.add("is-meeting"); say("Wooper, six ways", "");

  return {
    stop,
    // The next bit of it. Says whether there's any more
    step(ms) {
      n += ms; const k = cl(n / going), e = ease(k), far = cl(abs(to.x - from.x) / c.V);
      view = { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), z: max(1, lerp(from.z, to.z, e) - 0.35 * far * sin(k * PI)) * (1 + 0.04 * cl((n - going) / STAY) * (to.z > 1)) };
      if (fly) { const room = max(0, c.V / 2 - 80) / view.z; view.x = cl(view.x, spot[0] - room, spot[0] + room); } // (never losing sight of the light)
      if (i < 0 && !off) {
        c.wake(ease(cl((n - 300) / 1700))); if (n > 2100 && !shot) { shot = true; c.blast(); }
        place(); shine(1); if (n > going) { i = 0; send(who[0]); } return true;
      }
      if (i >= who.length || off) dusk = max(0, dusk - ms / 420); else dusk = max(0.9, dusk - ms / 2000);
      if (!off && i === 0) c.wake(1 - k);
      if (!off && i < who.length) {
        const left = LANDS * going - n;
        if (!mixed && n > 220) { mixed = 1; mix(who[i]); } else if (mixed === 1 && left < SHED) { mixed = 2; words.classList.add("is-shed"); }
        if (!met && k > LANDS) greet(who[i]);
        if (met && told < tale.length && (landed += ms) > 600) tell(tale, min(tale.length, ceil((landed - 600) / TYPED)));
      }
      shine(k); place();
      if (k < 1) return true;
      if (off || i >= who.length) { box.removeEventListener("keydown", key, true); if (!off && (gone += ms) < 2200) return true; view.z = 1; place(); if (!off) { off = true; leave(); } c.done(); return false; }
      if (n > going + STAY) { if (++i < who.length) send(who[i]); else { fly = null; say("That’s all six!", "Click anyone to see their move."); next(mid, 1700); } }
      return true;
    },
  };
}
