// WOOPER's hat for Austin: a cream felt cowboy hat with a dark band, drawn the way the art is (flat tones inside
// a dark line) in the art's own pixels, so it turns into characters with the rest of it. It rides on the head
const INK = "#1b1b22", FELT = "#efe2c4", SHADE = "#c9b189", LIGHT = "#fff8e6", BAND = "#333f48", GOLD = "#f8971f";
export const TALL = 62; // (how far it stands over the top of the head)
export function hat() {
  const bx = 84, by = -78, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 308; c.height = 150;
  const path = (d, fill, line = 0) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(p); } return p; };
  g.translate(-bx, -by); g.translate(238, 30); g.rotate(0.05); g.translate(-238, -30); g.lineJoin = g.lineCap = "round";
  // The back of the brim, the crown with its pinch, then the brim's front curling up at both sides
  path("M112 -6 C150 16 326 16 364 -6 C340 34 136 34 112 -6 Z", SHADE, 5);
  const crown = path("M164 24 C168 -14 172 -44 190 -54 C208 -62 222 -50 238 -46 C254 -50 268 -62 286 -54 C304 -44 308 -14 312 24 C270 38 206 38 164 24 Z", FELT);
  g.save(); g.clip(crown);
  path("M276 -70 L330 -70 L330 50 L262 50 C280 10 284 -30 276 -70 Z", SHADE); path("M238 -46 C230 -34 230 -22 236 -8 C246 -22 246 -34 238 -46 Z", SHADE);
  path("M182 -36 C188 -48 198 -50 206 -46 C194 -36 188 -18 186 -4 C180 -10 180 -26 182 -36 Z", LIGHT);
  path("M150 -2 C200 14 276 14 326 -2 L326 24 C276 38 200 38 150 24 Z", BAND); g.restore();
  path("M164 24 C168 -14 172 -44 190 -54 C208 -62 222 -50 238 -46 C254 -50 268 -62 286 -54 C304 -44 308 -14 312 24", null, 5);
  path("M106 -12 C100 -20 92 -12 98 0 C116 40 168 56 238 56 C308 56 360 40 378 0 C384 -12 376 -20 370 -12 C346 18 296 28 238 28 C180 28 130 18 106 -12 Z", FELT, 5);
  path("M118 14 C146 42 190 50 238 50 C286 50 330 42 358 14 C338 50 290 54 238 54 C186 54 138 50 118 14 Z", SHADE);
  path("M225 6 L251 6 L251 24 L225 24 Z", GOLD, 4);
  return { name: "hat", z: "front", pivot: [238, 30], poly: [], parent: "head", canvas: c, coat: c, bx, by, copy: true, worn: true };
}
// And Bevo's horns, out from under it on both sides: long, cream, dark at the tips. They're on the head too, behind it
export const SPAN = 28; // (how far they reach past the art's own side)
export function horns() {
  const bx = 8, by = -50, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 460; c.height = 150; g.translate(-bx, -by); g.lineJoin = "round";
  const path = (d, fill, line = 0) => { const p = new Path2D(d); g.fillStyle = fill; g.fill(p); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(p); } };
  for (const s of [1, -1]) {
    g.save(); g.translate(238, 0); g.scale(s, 1);
    path("M96 52 C150 60 196 40 214 -40 C222 -20 224 30 196 62 C168 92 124 92 92 82 Z", "#f4ead2", 5);
    path("M196 0 C204 -12 210 -24 214 -40 C222 -20 222 0 216 20 Z", "#4a4048"); path("M100 74 C140 84 172 78 194 52 C182 82 140 92 96 82 Z", "#cdb98f"); g.restore();
  }
  return { name: "horns", z: "back", pivot: [238, 60], poly: [], parent: "head", canvas: c, coat: c, bx, by, copy: true, worn: true };
}
