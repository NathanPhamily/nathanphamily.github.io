// The battle box over a Pokémon: its name and level, its types, and its HP. On the pond (js/pond.js),
// in the valley (js/meadow-controls.js) and on a legendary's card (js/legends.js)
const TYPES = {
  Water: "#2f6fd6", Ground: "#93571f", Ice: "#1c7f8f", Flying: "#5b6fc4", Normal: "#6b6a5a", Dragon: "#5b43c9", Fairy: "#b23d86",
  Psychic: "#c2305f", Grass: "#2f7a35", Poison: "#87409f", Rock: "#7d6a22", Steel: "#4f6b7c", Electric: "#866500", Fire: "#b5441c", Dark: "#5a4a42", Ghost: "#5d4a8a",
};
// types, then base HP
const DATA = {
  WOOPER: ["Water Ground", 55], QUAGSIRE: ["Water Ground", 95], LAPRAS: ["Water Ice", 130], SWABLU: ["Normal Flying", 45], WINGULL: ["Water Flying", 40],
  ALTARIA: ["Dragon Flying", 75], "MEGA ALTARIA": ["Dragon Fairy", 75], ARTICUNO: ["Ice Flying", 90], LUGIA: ["Psychic Flying", 106], SUICUNE: ["Water", 100], KYOGRE: ["Water", 100],
  LEAFEON: ["Grass", 65], SHAYMIN: ["Grass", 100], CELEBI: ["Psychic Grass", 100], BULBASAUR: ["Grass Poison", 45], CHIKORITA: ["Grass", 45], TURTWIG: ["Grass", 55],
  ROWLET: ["Grass Flying", 68], WHIMSICOTT: ["Grass Fairy", 60], DRAGONAIR: ["Dragon", 61], SWANNA: ["Water Flying", 75], BRAVIARY: ["Normal Flying", 100], NOCTOWL: ["Normal Flying", 100],
  TOGEPI: ["Fairy", 35], PELIPPER: ["Water Flying", 60], JUMPLUFF: ["Grass Flying", 75], MANTINE: ["Water Flying", 85], CLEFFA: ["Fairy", 50],
  TOGEKISS: ["Fairy Flying", 85], TAILLOW: ["Normal Flying", 40], STARLY: ["Normal Flying", 40], PIDOVE: ["Normal Flying", 50], TALONFLAME: ["Fire Flying", 78], EMOLGA: ["Electric Flying", 55],
  HONCHKROW: ["Dark Flying", 100], SKARMORY: ["Steel Flying", 65], DRAGAPULT: ["Dragon Ghost", 88], NOIVERN: ["Flying Dragon", 85], MINIOR: ["Rock Flying", 60], CORVIKNIGHT: ["Flying Steel", 98],
  ARCPER: ["Normal Ground", 98], ROPER: ["Electric Ground", 51], KROOKOPER: ["Ground Water", 81], WAILPER: ["Water Ground", 105], GOLEPER: ["Ground Water", 57], GOOPER: ["Dragon Ground", 78],
  REGIROCK: ["Rock", 80], REGICE: ["Ice", 80], REGISTEEL: ["Steel", 80],
};
export const typesOf = (name) => (DATA[name]?.[0] || "Normal").split(" ");
export const badges = (name) => typesOf(name).map((t) => `<i style="--type:${TYPES[t]}">${t}</i>`).join("");
// (worked out the way the games do, from its level and base HP)
export const fullHp = (name, lv) => Math.floor(((DATA[name]?.[1] || 60) * 2 * lv) / 100) + lv + 10;
export const BAR = '<div class="hp"><b>HP</b><span><em></em></span></div>';
export function fillBar(host, k) {
  const em = host.querySelector(".hp em");
  em.style.width = Math.round(k * 100) + "%";
  em.dataset.hp = k > 0.5 ? "" : k > 0.2 ? "low" : "red";
}

// Poking somebody takes a bite out of their HP; it grows back in a few seconds
const hurts = new Map();
const left = (key) => { const h = hurts.get(key); return h ? Math.min(1, h.k + Math.max(0, performance.now() - h.at - 500) / 9000) : 1; };
export function hurt(key, by = 0.16) { hurts.set(key, { k: Math.max(0.1, left(key) - by), at: performance.now() }); }

export function createTag(el) {
  el.innerHTML = `<p><b data-tag-name></b><span data-tag-lv></span></p><div class="types"></div>${BAR}<div class="tag__foot"><i class="xp"><em></em></i><span></span></div>`;
  const q = (s) => el.querySelector(s), name = q("[data-tag-name]"), lv = q("[data-tag-lv]"), types = q(".types"), xp = q(".xp"), num = q(".tag__foot span");
  let was = "", spot = "";
  return {
    hide() { if (!el.hidden) { el.hidden = true; was = ""; } },
    // who: { key, name, lv, shiny, xp (how far to the next level, if it's counted) }; box: where it is, in a view W wide; off: a
    // box it mustn't cover (left, top, right, bottom), if there is one
    show(who, box, W, off) {
      const k = left(who.key || who.name), full = fullHp(who.name, who.lv), now = [who.name, who.lv, who.shiny, who.xp, Math.round(k * full)].join();
      if (now !== was) {
        const fresh = el.hidden || name.textContent !== who.name + (who.shiny ? " ★" : "");
        was = now;
        name.textContent = who.name + (who.shiny ? " ★" : ""); lv.textContent = "Lv." + who.lv; num.textContent = Math.round(k * full) + " / " + full;
        if (fresh) types.innerHTML = badges(who.name);
        xp.style.visibility = who.xp == null ? "hidden" : ""; xp.firstChild.style.width = (who.xp || 0) * 100 + "%";
        fillBar(el, k);
      }
      el.hidden = false;
      const w = el.offsetWidth, h = el.offsetHeight, mid = box[0] + box[2] / 2, x = Math.round(Math.max(8, Math.min(W - w - 8, mid - w / 2))), up = box[1] - h - 14;
      const under = up < 6 || !!(off && x < off[2] && x + w > off[0] && up < off[3] && up + h > off[1]), y = Math.round(under ? box[1] + box[3] + 14 : up), at = x + "," + y + "," + under;
      if (at === spot) return;
      spot = at;
      el.classList.toggle("is-under", under);
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.style.setProperty("--tip", Math.round(Math.max(18, Math.min(w - 18, mid - x))) + "px");
    },
  };
}
