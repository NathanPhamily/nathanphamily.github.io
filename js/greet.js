// The camera for the pond's opening (startEntry in js/pond.js): it goes in close on whoever's being met, with
// their name, then draws back to the whole pond. A click, a key or a scroll ends it
const { min, max } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => v * v * (3 - 2 * v), lerp = (a, b, k) => a + (b - a) * k;
let AIM = 0.47;

export function createGreet(hero, stop) {
  const root = document.documentElement, over = document.createElement("div"), scene = [...hero.querySelectorAll(":scope > :is(canvas, .clouds, .pond-gloom)")];
  over.className = "greet";
  over.innerHTML = `<div class="greet__hello" hidden><p aria-hidden="true"><span></span><i></i></p><button class="key" type="button">Skip</button></div>`;
  // (whose pond it is, where the name box will be: the box itself waits until this is over)
  const plate = hero.querySelector(".plate"), tag = document.createElement("div");
  if (plate?.offsetWidth) {
    const a = plate.getBoundingClientRect(), b = hero.getBoundingClientRect();
    tag.className = "greet__name"; tag.style.cssText = `left:${a.left - b.left}px;top:${a.top - b.top}px;width:${a.width}px`;
    const top = document.createElement("div"), name = plate.querySelector("h1"), resume = plate.querySelector(".plate__resume");
    top.className = "plate__top";
    if (name) { const p = document.createElement("p"); p.innerHTML = name.innerHTML; const s = getComputedStyle(name); p.style.cssText = `font:${s.font};letter-spacing:${s.letterSpacing}`; top.append(p); }
    if (resume) { const a = resume.cloneNode(true); a.removeAttribute("data-pelipper"); a.setAttribute("aria-label", "Résumé PDF"); top.append(a); }
    tag.append(top);
    for (const q of [".affiliation", ".openTo", ".sofar"]) { const was = plate.querySelector(q), p = document.createElement("p"); if (!was) continue; if (q === ".openTo") p.className = "openTo"; p.innerHTML = was.innerHTML.replace(/<\/?a\b[^>]*>/g, ""); const s = getComputedStyle(was); p.style.cssText = `font:${s.font};letter-spacing:${s.letterSpacing}`; tag.append(p); }
    tag.style.padding = getComputedStyle(plate).padding;
    hero.append(tag);
    // (whoever's being met, up to 0.4 of the height, stands clear of its bottom edge)
    const tall = Math.min(hero.clientHeight, innerHeight); AIM = cl((tag.offsetTop + tag.offsetHeight + 18 + 0.21 * hero.clientHeight) / hero.clientHeight, 0.47, (tall / hero.clientHeight) * 0.62);
  }
  hero.querySelector(".nav").before(over);
  const hello = over.firstChild, [typed, rest] = hello.firstChild.children;
  let view = { x: 0, y: 0, z: 1 }, from = view, to = view, n = 0, ms = 0, last = 0, raf = 0, over_ = false, done = null, words = "", letters = 0, chase = null, shown = null, live = true;

  function place() {
    const W = hero.clientWidth, H = hero.clientHeight, { x, y, z } = view;
    const t = z < 1.001 ? "" : `${cl(W / 2 - x * z, W - W * z, 0).toFixed(2)}px ${cl(H * AIM - y * z, H - H * z, 0).toFixed(2)}px`;
    for (const el of scene) { el.style.transformOrigin = t && "0 0"; el.style.translate = t; el.style.scale = t && z.toFixed(4); }
    shown?.();
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = last ? min(40, now - last) : 0; last = now;
    if (root.dataset.still != null) return; // (the page is still opening)
    if (letters < words.length) { say(letters + dt / 26); hello.hidden = false; }
    if (chase) { const v = chase(), k = 1 - Math.exp(-dt / 130); view = { x: lerp(view.x, v.x, k), y: lerp(view.y, v.y, k), z: lerp(view.z, v.z, k) }; place(); return; }
    n += dt; const k = cl(n / (ms || 1)), e = ease(k);
    // (it never quite stops: once it's there it keeps easing in a little)
    view = { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), z: lerp(from.z, to.z, e) * (1 + 0.05 * cl((n - ms) / 1800) * (to.z > 1)) };
    place();
    if (k >= 1 && done) { const f = done; done = null; f(); }
  }
  // (the whole line's there from the start, unseen, so the box never changes size as it's typed)
  function say(to) { letters = min(to, words.length); const k = Math.floor(letters); typed.textContent = words.slice(0, k); rest.textContent = words.slice(k); hello.classList.toggle("is-said", k === words.length); }
  const go = (t, d) => { chase = null; from = view; to = t; ms = d; n = 0; if (!d) view = t; place(); };
  const key = (e) => { if (!["Tab", "Shift", "Control", "Alt", "Meta"].includes(e.key) && !(["Enter", " "].includes(e.key) && e.target.closest?.("a, button"))) stop(); };
  const wheel = (e) => { e.preventDefault(); stop(); };
  over.addEventListener("click", stop); over.addEventListener("wheel", wheel, { passive: false }); addEventListener("keydown", key);
  root.dataset.greet = ""; raf = requestAnimationFrame(frame);

  return {
    go,
    // Staying with whoever's on the move: at() says where they are, asked every frame
    follow(at) { chase = at; },
    hello(text) { if (text !== words) { words = text; say(0); } },
    // Back to the whole pond; what's written on it comes back once WOOPER's down from there
    end(d) {
      if (over_) return; over_ = true;
      hello.classList.add("is-gone"); setTimeout(() => hello.remove(), 240);
      done = () => { cancelAnimationFrame(raf); view.z = 1; place(); live = false; };
      go({ x: hero.clientWidth / 2, y: hero.clientHeight * AIM, z: 1 }, d);
    },
    // Straight back, all of it (the window's changed size, and the pond has to be measured as it is)
    cut() { over_ = true; chase = done = null; cancelAnimationFrame(raf); live = false; view = { x: 0, y: 0, z: 1 }; place(); this.words(); tag.remove(); },
    // For something painted over the scene: how far across, down and in it is, and a call whenever that changes
    at() { const W = hero.clientWidth, H = hero.clientHeight, { x, y, z } = view; return z < 1.001 ? [0, 0, 1] : [cl(W / 2 - x * z, W - W * z, 0), cl(H * AIM - y * z, H - H * z, 0), z]; },
    drawn(f) { shown = f; }, live: () => live,
    words() { removeEventListener("keydown", key); over.remove(); delete root.dataset.greet; tag.classList.add("is-over"); setTimeout(() => tag.remove(), 450); },
  };
}
